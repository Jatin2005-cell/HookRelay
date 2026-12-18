import { Router } from "express";
import { createEvent } from "../controllers/event.controller.js";
import { apiKeyAuth } from "../middleware/apiKeyAuth.js";

const router = Router();

router.use(apiKeyAuth);
router.post("/", createEvent);

export default router;