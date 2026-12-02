export async function updatePrototypeVolunteerTask(taskId, status) {
  await new Promise((resolve) => window.setTimeout(resolve, 500))

  return {
    taskId,
    status,
    prototypeReference: `LOCAL-${Date.now().toString().slice(-6)}`,
  }
}
