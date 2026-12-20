import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pool } from "./config/db.js";
import { env } from "./config/env.js";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { apiRateLimiter } from "./middleware/rateLimit.middleware.js";
import { ApiError } from "./utils/ApiError.js";
import { ApiResponse } from "./utils/ApiResponse.js";
import { httpLogger, logger } from "./utils/logger.js";
import router from "./routes/auth.routes.js";
import clinicRouter from "./routes/clinic.routes.js";
import doctorRouter from "./routes/doctor.routes.js";
import publicQueueRouter from "./routes/publicQueue.routes.js";
import queueRouter from "./routes/queue.routes.js";
import staffRouter from "./routes/staff.routes.js";
import visitRequestRouter from "./routes/visitRequest.routes.js";
const app = express();

app.set("trust proxy", 1);
app.use(httpLogger);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { status: "ok", database: "connected" },
          "Service is healthy",
        ),
      );
  } catch (error) {
    logger.error({ err: error }, "Health check database query failed");
    res
      .status(503)
      .json(
        new ApiResponse(
          503,
          { status: "degraded", database: "disconnected" },
          "Service unavailable",
        ),
      );
  }
});

app.use("/api", apiRateLimiter);
app.use("/api", router);
app.use("/api", clinicRouter);
app.use("/api", doctorRouter);
app.use("/api", staffRouter);
app.use("/api/queues", queueRouter);
app.use("/api/visit-requests", visitRequestRouter);
app.use("/api/public", publicQueueRouter);

app.use((req, _res, next) => {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
});

app.use(errorMiddleware);

export default app;
