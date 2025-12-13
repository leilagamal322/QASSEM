const Joi = require('joi');

const saveProgressSchema = Joi.object({
  level: Joi.number()
    .integer()
    .min(1)
    .optional(),
  score: Joi.number()
    .min(0)
    .optional(),
  playTime: Joi.number()
    .min(0)
    .optional(),
  memoryFragments: Joi.array()
    .items(
      Joi.object({
        fragmentId: Joi.string().required(),
        location: Joi.object({
          x: Joi.number(),
          y: Joi.number(),
          z: Joi.number()
        }).optional()
      })
    )
    .optional(),
  gameState: Joi.object()
    .optional(),
  version: Joi.string()
    .optional()
});

const updateScoreSchema = Joi.object({
  score: Joi.number()
    .min(0)
    .required()
});

module.exports = {
  saveProgressSchema,
  updateScoreSchema
};

