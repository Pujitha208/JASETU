import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canAccessRoute,
  getPostLoginPath,
  getRoleHomePath,
  isProtectedRoute,
} from '../src/lib/accessControl.js'

test('identifies protected admin and volunteer routes', () => {
  assert.equal(isProtectedRoute('/admin'), true)
  assert.equal(isProtectedRoute('/admin#incidents'), true)
  assert.equal(isProtectedRoute('/volunteer'), true)
  assert.equal(isProtectedRoute('/pilgrim'), false)
  assert.equal(isProtectedRoute('/login'), false)
})

test('preserves valid protected post-login destinations for matching roles', () => {
  assert.equal(getPostLoginPath('/admin', 'admin'), '/admin')
  assert.equal(getPostLoginPath('/admin#incidents', 'admin'), '/admin#incidents')
  assert.equal(getPostLoginPath('/volunteer', 'volunteer'), '/volunteer')
})

test('redirects cross-role or unsafe destinations to role home', () => {
  assert.equal(getPostLoginPath('/admin', 'volunteer'), '/volunteer')
  assert.equal(getPostLoginPath('/volunteer', 'admin'), '/admin')
  assert.equal(getPostLoginPath('/login', 'admin'), '/admin')
  assert.equal(getPostLoginPath('/pilgrim', 'volunteer'), '/volunteer')
  assert.equal(getPostLoginPath('//example.com', 'admin'), '/admin')
  assert.equal(getPostLoginPath(undefined, 'volunteer'), '/volunteer')
})

test('enforces route access by role and resolves home paths', () => {
  assert.equal(getRoleHomePath('admin'), '/admin')
  assert.equal(getRoleHomePath('volunteer'), '/volunteer')
  assert.equal(getRoleHomePath(null), '/')

  assert.equal(canAccessRoute('/admin', 'admin'), true)
  assert.equal(canAccessRoute('/admin', 'volunteer'), false)
  assert.equal(canAccessRoute('/admin', null), false)

  assert.equal(canAccessRoute('/volunteer', 'volunteer'), true)
  assert.equal(canAccessRoute('/volunteer', 'admin'), false)
  assert.equal(canAccessRoute('/volunteer', null), false)

  assert.equal(canAccessRoute('/', null), true)
  assert.equal(canAccessRoute('/pilgrim', null), true)
})
