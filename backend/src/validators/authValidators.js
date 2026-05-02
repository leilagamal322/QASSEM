const Joi = require('joi');
const { emailFieldSchema } = require('../utils/email');

const registerSchema = Joi.object({
  username: Joi.string()
    .min(3)
    .max(30)
    .pattern(/^[a-zA-Z0-9_]+$/)
    .required()
    .messages({
      'string.pattern.base': 'Username can only contain letters, numbers, and underscores'
    }),
  email: emailFieldSchema.required(),
  password: Joi.string()
    .min(8)
    .required()
    .messages({
      'string.min': 'Password must be at least 8 characters long'
    })
});

const loginSchema = Joi.object({
  email: emailFieldSchema.required(),
  password: Joi.string()
    .required()
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string()
    .required()
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string()
    .required()
});

const verifyEmailSchema = Joi.object({
  token: Joi.string().required()
});

const resendVerificationSchema = Joi.object({
  email: emailFieldSchema.required()
});

const googleAuthSchema = Joi.object({
  idToken: Joi.string().required()
});

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  logoutSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  googleAuthSchema
};

