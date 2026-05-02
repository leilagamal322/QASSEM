const Joi = require('joi');

/**
 * Stricter than RFC-ish regex: requires a real-looking domain (≥2 segments)
 * and a TLD from the built-in IANA list bundled with Joi.
 */
const emailFieldSchema = Joi.string()
  .trim()
  .lowercase()
  .max(254)
  .email({
    minDomainSegments: 2,
    tlds: { allow: true }
  });

function isValidEmail(email) {
  const { error } = emailFieldSchema.validate(email);
  return !error;
}

module.exports = {
  emailFieldSchema,
  isValidEmail
};
