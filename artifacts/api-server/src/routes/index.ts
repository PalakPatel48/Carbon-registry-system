import { Router, type IRouter } from "express";
import healthRouter from "./health";
import stakeholdersRouter from "./stakeholders";
import projectsRouter from "./projects";
import mrvRouter from "./mrv";
import votesRouter from "./votes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(stakeholdersRouter);
router.use(projectsRouter);
router.use(mrvRouter);
router.use(votesRouter);

export default router;
