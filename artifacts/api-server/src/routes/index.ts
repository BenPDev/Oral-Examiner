import { Router, type IRouter } from "express";
import multer from "multer";
import healthRouter from "./health";
import sessionStartRouter from "./session-start";
import ttsRouter from "./tts";
import processTurnRouter from "./process-turn";
import evaluateRouter from "./evaluate";
import sessionsRouter from "./sessions";
import sessionQuestionsRouter from "./session-questions";
import disciplinesRouter from "./disciplines";
import questionBankRouter from "./question-bank";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const router: IRouter = Router();

router.use(healthRouter);
router.use("/session-start", sessionStartRouter);
router.use("/tts", ttsRouter);
router.use("/process-turn", upload.single('file'), processTurnRouter);
router.use("/evaluate", evaluateRouter);
router.use("/sessions", sessionsRouter);
router.use("/sessions", sessionQuestionsRouter);
router.use("/disciplines", disciplinesRouter);
router.use("/question-bank", questionBankRouter);

export default router;
