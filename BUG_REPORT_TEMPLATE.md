# Bug Report

## Bug ID
`BUG-XXX`

## Title
<!-- Short, descriptive title -->

## Severity
- [ ] **Critical** — System crash, data loss, security vulnerability
- [ ] **High** — Major feature broken, no workaround
- [ ] **Medium** — Feature partially broken, workaround exists
- [ ] **Low** — Cosmetic issue, minor inconvenience

## Environment
- **Backend Version**: (e.g., 1.0.0)
- **Node.js Version**: (e.g., 18.19.0)
- **OS**: (e.g., Windows 10, Ubuntu 22.04)
- **MongoDB**: (e.g., in-memory / Atlas 7.0)
- **Branch**: (e.g., `main`, `feature/auth`)

## Description
<!-- Clear description of what went wrong -->

## Steps to Reproduce
1. 
2. 
3. 

## Expected Behavior
<!-- What should happen -->

## Actual Behavior
<!-- What actually happens -->

## Evidence

### Error Logs
```
Paste relevant error output / stack trace here
```

### Failing Test (if applicable)
```
Test suite: 
Test name:  
Error:      
```

### Screenshots / Request-Response
<!-- Attach screenshots or paste HTTP request/response if relevant -->

```
# Example API call
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@test.com",
  "password": "password123"
}

# Response
HTTP 500
{
  "success": false,
  "error": "..."
}
```

## Root Cause Analysis
<!-- After investigation, what caused the bug? -->

## Fix Applied
<!-- Description of the fix, with file paths and line references -->

- **File(s) changed**: 
- **Commit**: 
- **Test added/updated**: 

## Verification
- [ ] Fix implemented
- [ ] Existing tests pass (`npm test`)
- [ ] New/updated test covers this bug specifically
- [ ] Code reviewed
- [ ] Merged to target branch

## Related Issues
<!-- Links to related bugs, PRs, or tasks -->

---

*Reported by*:  
*Date*:  
*Assigned to*:  
*Status*: `Open` | `In Progress` | `Fixed` | `Verified` | `Closed`
