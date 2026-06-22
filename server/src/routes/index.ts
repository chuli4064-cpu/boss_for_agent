import { Router } from "express";
import { created, send } from "../controllers/apiController.ts";
import { authenticate } from "../middleware/auth.ts";
import * as service from "../services/mvpService.ts";

export const apiRouter = Router();

// 所有业务接口均需登录令牌。认证路由（/api/auth/*）在 app.ts 中先于本路由挂载，不受此限制。
apiRouter.use(authenticate);

apiRouter.get("/dashboard/summary", send(() => service.dashboardSummary()));

apiRouter.get("/agents", send(() => service.listAgents()));
apiRouter.get("/agents/:id", send((request) => service.getAgent(request.params.id)));
apiRouter.post("/agents", created((request) => service.createAgent(request.body)));
apiRouter.put("/agents/:id", send((request) => service.updateAgent(request.params.id, request.body)));
apiRouter.delete("/agents/:id", send((request) => service.deleteAgent(request.params.id)));

apiRouter.get("/workflows", send(() => service.listWorkflows()));
apiRouter.get("/workflows/:id", send((request) => service.getWorkflow(request.params.id)));
apiRouter.post("/workflows", created((request) => service.createWorkflow(request.body)));
apiRouter.put("/workflows/:id", send((request) => service.updateWorkflow(request.params.id, request.body)));
apiRouter.delete("/workflows/:id", send((request) => service.deleteWorkflow(request.params.id)));

apiRouter.get("/runs", send(() => service.listRuns()));
apiRouter.get("/runs/:id", send((request) => service.getRun(request.params.id)));
apiRouter.post("/runs", created((request) => service.createRun(request.body)));
apiRouter.put("/runs/:id", send((request) => service.updateRun(request.params.id, request.body)));
apiRouter.delete("/runs/:id", send((request) => service.deleteRun(request.params.id)));
apiRouter.get("/runs/:runId/steps", send((request) => service.listRunSteps(request.params.runId)));
apiRouter.post("/runs/:runId/steps", created((request) => service.createRunStep(request.params.runId, request.body)));

apiRouter.get("/tools", send(() => service.listTools()));
apiRouter.get("/tools/:id", send((request) => service.getTool(request.params.id)));
apiRouter.post("/tools", created((request) => service.createTool(request.body)));
apiRouter.put("/tools/:id", send((request) => service.updateTool(request.params.id, request.body)));
apiRouter.delete("/tools/:id", send((request) => service.deleteTool(request.params.id)));

apiRouter.get("/knowledge", send(() => service.knowledgeOverview()));
apiRouter.get("/knowledge/folders", send(() => service.listKnowledgeFolders()));
apiRouter.post("/knowledge/folders", created((request) => service.createKnowledgeFolder(request.body)));
apiRouter.put("/knowledge/folders/:id", send((request) => service.updateKnowledgeFolder(request.params.id, request.body)));
apiRouter.delete("/knowledge/folders/:id", send((request) => service.deleteKnowledgeFolder(request.params.id)));
apiRouter.get("/knowledge/documents", send(() => service.listKnowledgeDocuments()));
apiRouter.get("/knowledge/documents/:id", send((request) => service.getKnowledgeDocument(request.params.id)));
apiRouter.post("/knowledge/documents", created((request) => service.createKnowledgeDocument(request.body)));
apiRouter.put("/knowledge/documents/:id", send((request) => service.updateKnowledgeDocument(request.params.id, request.body)));
apiRouter.delete("/knowledge/documents/:id", send((request) => service.deleteKnowledgeDocument(request.params.id)));
apiRouter.post("/knowledge/upload", created((request) => service.createKnowledgeDocument(request.body)));

apiRouter.get("/roles", send(() => service.listRoles()));
apiRouter.get("/permissions", send(() => service.permissionOverview()));
apiRouter.patch("/permissions/:id/status", send((request) => service.setPermissionStatus(request.params.id, request.body.status)));
apiRouter.patch("/permissions/roles/:id/status", send((request) => service.setPermissionRoleStatus(request.params.id, request.body.status)));
apiRouter.get("/roles/:id", send((request) => service.getRole(request.params.id)));
apiRouter.post("/roles", created((request) => service.createRole(request.body)));
apiRouter.put("/roles/:id", send((request) => service.updateRole(request.params.id, request.body)));
apiRouter.delete("/roles/:id", send((request) => service.deleteRole(request.params.id)));
apiRouter.get("/roles/:roleId/permissions", send((request) => service.listRolePermissions(request.params.roleId)));
apiRouter.post("/roles/:roleId/permissions", send((request) => service.saveRolePermissions(request.params.roleId, request.body)));

apiRouter.get("/database/connections", send(() => service.listDatabaseConnections()));
apiRouter.get("/database/stats", send(() => service.databaseStats()));
apiRouter.get("/database/sync-logs", send(() => service.databaseSyncLogs()));
apiRouter.get("/database/agent-bindings", send(() => service.agentDatabaseBindings()));
apiRouter.post("/database/agent-bindings", send((request) => service.saveAgentDatabaseBindings(request.body)));
apiRouter.post("/database/query", send((request) => service.executeDatabaseQuery(request.body)));
apiRouter.get("/database/connections/:id", send((request) => service.getDatabaseConnection(request.params.id)));
apiRouter.post("/database/connections", created((request) => service.createDatabaseConnection(request.body)));
apiRouter.put("/database/connections/:id", send((request) => service.updateDatabaseConnection(request.params.id, request.body)));
apiRouter.delete("/database/connections/:id", send((request) => service.deleteDatabaseConnection(request.params.id)));
apiRouter.post("/database/connections/:id/test", send((request) => service.testDatabaseConnection(request.params.id)));
apiRouter.post("/database/connections/test", send((request) => service.testDatabaseConnection(request.body)));
apiRouter.post("/database/connections/:id/sync-schema", send((request) => service.syncDatabaseSchema(request.params.id)));
apiRouter.get("/database/connections/:id/schema", send((request) => service.databaseSchema(request.params.id)));
apiRouter.get("/database/connections/:id/tables/:tableName/columns", send((request) => service.databaseColumns(request.params.id, request.params.tableName)));
apiRouter.get("/database/connections/:id/tables/:tableName/preview", send((request) => service.databasePreview(request.params.id, request.params.tableName, Number(request.query.limit || 20))));
