import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getPostLoginPath,
  isProtectedRoute,
} from '../src/lib/accessControl.js'

test('identifies protected admin and volunteer routes', () => {
  assert.equal(isProtectedRoute('/admin'), true)
  assert.equal(isProtectedRoute('/admin#incidents'), true)
  assert.equal(isProtectedRoute('/volunteer'), true)
  assert.equal(isProtectedRoute('/pilgrim'), false)
  assert.equal(isProtectedRoute('/login'), false)
})

test('preserves valid protected post-login destinations', () => {
  assert.equal(getPostLoginPath('/admin'), '/admin')
  assert.equal(getPostLoginPath('/admin#incidents'), '/admin#incidents')
  assert.equal(getPostLoginPath('/volunteer'), '/volunteer')
})

test('rejects unsafe or public post-login destinations', () => {
  assert.equal(getPostLoginPath('/login'), '/admin')
  assert.equal(getPostLoginPath('/pilgrim'), '/admin')
  assert.equal(getPostLoginPath('//example.com'), '/admin')
  assert.equal(getPostLoginPath(undefined), '/admin')
})
