export class AssignmentContractNotAvailableError extends Error {
  constructor() {
    super('Assignment backend contract is not approved')
    this.name = 'AssignmentContractNotAvailableError'
  }
}

export async function listAssignments() {
  throw new AssignmentContractNotAvailableError()
}

export async function createAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function acknowledgeAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function startAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function completeAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function reassignAssignment() {
  throw new AssignmentContractNotAvailableError()
}

export async function cancelAssignment() {
  throw new AssignmentContractNotAvailableError()
}
