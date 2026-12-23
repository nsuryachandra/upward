const { Notification } = require('../models/Communication');
const { Review } = require('../models/Engagement');
const { Course } = require('../models/Course');

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getDateStringInTimezone(date = new Date(), timeZone = 'Asia/Kolkata') {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return new Date(date).toISOString().slice(0, 10);
  }
}

function getPreviousDateString(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  utc.setUTCDate(utc.getUTCDate() - 1);
  return utc.toISOString().slice(0, 10);
}

function sanitizeTextInput(text = '') {
  if (typeof text !== 'string') return '';
  return text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

async function createNotification({ recipient, type = 'system', title, message, link = '' }) {
  try {
    if (!recipient) return null;
    return await Notification.create({
      recipient,
      type,
      title,
      message,
      link,
    });
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
}

async function recalculateCourseRating(courseId) {
  const reviews = await Review.find({ course: courseId }).select('rating');
  const count = reviews.length;
  const average =
    count > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1))
      : 0;

  await Course.findByIdAndUpdate(courseId, {
    $set: { averageRating: average, reviewCount: count },
  });
}

module.exports = {
  escapeRegex,
  getDateStringInTimezone,
  getPreviousDateString,
  sanitizeTextInput,
  createNotification,
  recalculateCourseRating,
};
