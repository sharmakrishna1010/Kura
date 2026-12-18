
import mongoose, { Schema } from "mongoose";

const docSchema = new Schema(
    {
        userId: {
            type: String,
            required: true,
            index: true,
        },

        filename: {
            type: String,
            required: true,
        },

        r2Key: {
            type: String,
            required: true,
        },

        sizeBytes: {
            type: Number,
            required: true,
        },

        pageCount: {
            type: Number,
            required: true,
        },

        status: {
            type: String,
            enum: ["processing", "ready", "failed"],
            default: "processing",
        },
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: false,
        },
    }
);


const chunkSchema = new Schema({
    documentId: {
        type: Schema.Types.ObjectId,
        ref: "Doc",
        required: true,
        index: true,
    },

    userId: {
        type: String,
        required: true,
    },

    page: {
        type: Number,
        required: true,
    },

    chunkIndex: {
        type: Number,
        required: true,
    },

    content: {
        type: String,
        required: true,
    },

    tokenCount: {
        type: Number,
        required: true,
    },

    embedding: {
        type: [Number],
        required: true,
        select: false,
    },
});


const conversationSchema = new Schema(
    {
        userId: {
            type: String,
            required: true,
        },

        documentId: {
            type: Schema.Types.ObjectId,
            ref: "Doc",
            required: true,
        },

        documentName: {
            type: String,
            required: true,
        },

        title: {
            type: String,
            required: true,
            default: "New chat",
        },

        lastMessageAt: {
            type: Date,
            default: Date.now,
        },

        userMessageCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        assistantMessageCount: {
            type: Number,
            default: 0,
            min: 0,
        },

        messageCountsInitialized: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: true,
        },
    }
);

conversationSchema.index({
    userId: 1,
    documentId: 1,
});

conversationSchema.index({
    userId: 1,
    lastMessageAt: -1,
});


const messageSchema = new Schema(
    {
        conversationId: {
            type: Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
        },

        userId: {
            type: String,
            required: true,
        },

        role: {
            type: String,
            enum: ["user", "assistant"],
            required: true,
        },

        content: {
            type: String,
            required: true,
        },

        citedPages: {
            type: [Number],
            default: [],
        },

        tokensIn: {
            type: Number,
            default: 0,
        },

        tokensOut: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: false,
        },
    }
);

messageSchema.index({
    conversationId: 1,
    createdAt: 1,
});


const usageMonthlySchema = new Schema({
    userId: {
        type: String,
        required: true,
    },

    period: {
        type: String,
        required: true,
    },

    tokensUsed: Number,
});

usageMonthlySchema.index(
    { userId: 1, period: 1 },
    { unique: true }
);


const usageDailySchema = new Schema({
    userId: {
        type: String,
        required: true,
    },

    day: {
        type: String,
        required: true,
    },

    questions: Number,
});

usageDailySchema.index(
    { userId: 1, day: 1 },
    { unique: true }
);

const rateLimitSchema = new Schema({
    _id: {
        type: String,
        required: true,
    },

    count: Number,

    expiresAt: {
        type: Date,
        expires: 0,
    },
});


const m = mongoose.models;

export const Doc =
    m.Doc || mongoose.model("Doc", docSchema, "documents");

export const Chunk =
    m.Chunk || mongoose.model("Chunk", chunkSchema, "chunks");

export const Conversation =
    m.Conversation ||
    mongoose.model("Conversation", conversationSchema, "conversations");

export const Message =
    m.Message ||
    mongoose.model("Message", messageSchema, "messages");

export const UsageMonthly =
    m.UsageMonthly ||
    mongoose.model("UsageMonthly", usageMonthlySchema, "usage_monthly");

export const UsageDaily =
    m.UsageDaily ||
    mongoose.model("UsageDaily", usageDailySchema, "usage_daily");

export const RateLimit =
    m.RateLimit ||
    mongoose.model("RateLimit", rateLimitSchema, "rate_limits");
