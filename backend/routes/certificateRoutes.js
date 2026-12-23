const express = require('express');
const crypto = require('crypto');
const { Course } = require('../models/Course');
const { Enrollment } = require('../models/Learning');
const { Certificate } = require('../models/Platform');
const { protect, requireRole, isValidObjectId } = require('../middleware/auth');
const {
  buildStudentCurriculumState,
  buildBatchCurriculumStates,
  checkAndAwardAchievements,
} = require('../utils/learningProgress');
const { createNotification } = require('../utils/helpers');
const { streamCertificatePdf } = require('../utils/certificatePdf');

const router = express.Router();

function generateCertificateId() {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `UPW-${year}-${code}`;
}

// GET /api/v1/certificates/verify/:certificateId — Public verification endpoint
router.get('/verify/:certificateId', async (req, res, next) => {
  try {
    const cert = await Certificate.findOne({
      certificateId: req.params.certificateId.trim().toUpperCase(),
    });

    if (!cert) {
      return res.status(404).json({
        valid: false,
        message: 'No matching certificate record was found for this identifier.',
      });
    }

    res.json({
      valid: true,
      certificate: {
        certificateId: cert.certificateId,
        studentName: cert.studentName,
        courseTitle: cert.courseTitle,
        instructorName: cert.instructorName,
        issuedAt: cert.issuedAt,
        platform: 'Upward — Learning Management System',
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/certificates — Student's earned certificates & eligible courses
router.get('/', protect, requireRole('student'), async (req, res, next) => {
  try {
    const [certificates, enrollments] = await Promise.all([
      Certificate.find({ student: req.user._id })
        .populate('course', 'title category difficulty artworkTheme')
        .sort({ issuedAt: -1 }),
      Enrollment.find({ student: req.user._id }).populate('course', 'title instructor'),
    ]);

    const issuedCourseIds = new Set(certificates.map((c) => String(c.course?._id || c.course)));
    const candidateCourseIds = enrollments
      .filter((enr) => enr.course && !issuedCourseIds.has(String(enr.course._id)))
      .map((enr) => enr.course._id);

    const statesMap = await buildBatchCurriculumStates(candidateCourseIds, req.user._id);
    const eligibleCourses = [];

    for (const enr of enrollments) {
      if (!enr.course || issuedCourseIds.has(String(enr.course._id))) continue;
      const state = statesMap.get(String(enr.course._id));
      if (state && state.isEligibleForCertificate) {
        eligibleCourses.push({
          courseId: enr.course._id,
          title: enr.course.title,
        });
      }
    }

    res.json({ certificates, eligibleCourses });
  } catch (error) {
    next(error);
  }
});

// POST /api/v1/certificates/generate — Issue certificate after backend eligibility verification
router.post('/generate', protect, requireRole('student'), async (req, res, next) => {
  try {
    const { courseId } = req.body;
    if (!isValidObjectId(courseId)) {
      return res.status(400).json({ message: 'Valid courseId is required.', code: 'INVALID_ID' });
    }

    const course = await Course.findById(courseId).populate('instructor', 'name');
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const existing = await Certificate.findOne({ student: req.user._id, course: course._id });
    if (existing) {
      return res.status(409).json({
        message: 'A certificate has already been issued for this course.',
        certificate: existing,
      });
    }

    const state = await buildStudentCurriculumState(course._id, req.user._id);
    if (!state || !state.enrollment) {
      return res.status(403).json({
        message: 'You are not enrolled in this course.',
        code: 'ENROLLMENT_REQUIRED',
      });
    }

    if (!state.isEligibleForCertificate) {
      return res.status(403).json({
        message: 'Complete all required lessons, practice activities, and assessments to earn your certificate.',
        code: 'CERTIFICATE_INELIGIBLE',
        completedRequiredCount: state.completedRequiredCount,
        requiredCount: state.requiredCount,
      });
    }

    const certificate = await Certificate.create({
      certificateId: generateCertificateId(),
      student: req.user._id,
      course: course._id,
      studentName: req.user.name,
      courseTitle: course.title,
      instructorName: course.instructor?.name || 'Upward Instructor',
      issuedAt: new Date(),
    });

    const newlyUnlockedBadges = await checkAndAwardAchievements(req.user._id);

    await createNotification({
      recipient: req.user._id,
      type: 'certificate',
      title: `Certificate Issued: ${course.title}`,
      message: `Certificate ID ${certificate.certificateId} is ready to download and verify.`,
      link: '/student/certificates',
    });

    res.status(201).json({
      message: 'Certificate generated successfully.',
      certificate,
      newlyUnlockedBadges,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/certificates/:certificateId/download — Stream PDF certificate via PDFKit helper
router.get('/:certificateId/download', protect, async (req, res, next) => {
  try {
    const cert = await Certificate.findOne({
      certificateId: req.params.certificateId.trim().toUpperCase(),
    });
    if (!cert) return res.status(404).json({ message: 'Certificate not found.' });

    if (String(cert.student) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You do not have permission to download this certificate.' });
    }

    streamCertificatePdf(cert, res);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
