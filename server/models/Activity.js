const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'assignment_created',
        'assignment_updated',
        'assignment_completed',
        'assignment_reopened',
        'assignment_deleted',
        'study_goal_created',
        'study_goal_updated',
        'study_goal_completed',
        'study_goal_reopened',
        'study_goal_deleted',
      ],
      required: true,
    },
    entityType: {
      type: String,
      enum: ['assignment', 'study_goal'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    subject: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
