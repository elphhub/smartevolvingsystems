// AI-0: Project Intake Agent (stub)
async function run(project) {
  // In a real implementation: validate input, clone repo or extract zip
  return {
    projectId: project._id,
    name: project.name,
    sourceType: project.sourceType,
    localPath: project.localPath || null,
    status: 'PROJECT_READY'
  };
}

module.exports = { run };
