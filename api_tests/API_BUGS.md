# WantApply API Bugs

This document lists all bugs found during API testing of the WantApply job creation endpoint.

**API Endpoint:** `POST https://api.wantapply.com/api/v1/jobs`

**Test Date:** 2025-12-07

---

## Bug #1: GDPR Consent Not Validated

**Severity:** High

**Description:** The API accepts job creation requests with `gdprConsent: false`. GDPR consent should be mandatory for job postings that collect personal data.

**Steps to Reproduce:**
1. Send POST request to `/api/v1/jobs` with valid job data
2. Set `gdprConsent: false` in the request body
3. Observe that the job is created successfully (HTTP 201)

**Expected Behavior:** API should return 400 or 422 error when `gdprConsent` is `false`

**Actual Behavior:** API returns 201 and creates the job

**Test:** `test_jobs.py::TestJobCreation::test_create_job_with_gdpr_consent_false`

---

## Bug #2: Missing Authentication Requirement

**Severity:** Critical

**Description:** The API allows job creation without authentication when the `Origin` header is set to `https://wantapply.com`. This could allow spam job postings.

**Steps to Reproduce:**
1. Send POST request to `/api/v1/jobs` without `Authorization` header
2. Include `Origin: https://wantapply.com` header
3. Include valid job data in request body
4. Observe that the job is created successfully (HTTP 201)

**Expected Behavior:** API should return 401 Unauthorized or 403 Forbidden

**Actual Behavior:** API returns 201 and creates the job

**Security Impact:** Attackers could flood the platform with spam job postings

**Test:** `test_jobs.py::TestJobCreation::test_create_job_unauthenticated`

---

## Bug #3: Invalid Employment Types Accepted

**Severity:** Medium

**Description:** The API accepts any string value for `employmentTypes` without validation. Valid values should be: `fulltime`, `parttime`, `freelance`.

**Steps to Reproduce:**
1. Send POST request to `/api/v1/jobs` with valid job data
2. Set `employmentTypes: ["invalid_type"]` in the request body
3. Observe that the job is created successfully (HTTP 201)

**Expected Behavior:** API should return 400 or 422 error for invalid employment types

**Actual Behavior:** API returns 201 and creates the job with invalid data

**Test:** `test_jobs.py::TestJobCreationEmploymentTypes::test_create_job_with_invalid_employment_type`

---

## Bug #4: Empty Employment Types Accepted

**Severity:** Medium

**Description:** The API accepts an empty array for `employmentTypes`. At least one employment type should be required.

**Steps to Reproduce:**
1. Send POST request to `/api/v1/jobs` with valid job data
2. Set `employmentTypes: []` in the request body
3. Observe that the job is created successfully (HTTP 201)

**Expected Behavior:** API should return 400 or 422 error when employment types is empty

**Actual Behavior:** API returns 201 and creates the job without employment type

**Test:** `test_jobs.py::TestJobCreationEmploymentTypes::test_create_job_with_empty_employment_types`

---

## Bug #5: Invalid Workplace Types Accepted

**Severity:** Medium

**Description:** The API accepts any string value for `workplaceTypes` without validation. Valid values should be: `remote`, `hybrid`, `onsite`.

**Steps to Reproduce:**
1. Send POST request to `/api/v1/jobs` with valid job data
2. Set `workplaceTypes: ["office"]` in the request body (invalid value)
3. Observe that the job is created successfully (HTTP 201)

**Expected Behavior:** API should return 400 or 422 error for invalid workplace types

**Actual Behavior:** API returns 201 and creates the job with invalid data

**Test:** `test_jobs.py::TestJobCreationWorkplaceTypes::test_create_job_with_invalid_workplace_type`

---

## Bug #6: Server Error (500) on Duplicate URL

**Severity:** High

**Description:** When attempting to create a job with a URL that already exists, the API returns a 500 Internal Server Error instead of a proper validation error.

**Steps to Reproduce:**
1. Create a job with `url: "test-job-123"`
2. Try to create another job with the same `url: "test-job-123"`
3. Observe that the API returns 500 Internal Server Error

**Expected Behavior:** API should return 409 Conflict or 422 Validation Error with a clear message

**Actual Behavior:** API returns 500 Internal Server Error (unhandled exception)

**Impact:** Poor user experience, potential data corruption, server logs filled with errors

**Test:** `test_jobs.py::TestJobCreationDuplicateUrl::test_create_job_with_duplicate_url`

---

## Summary

| Bug # | Title | Severity | Status |
|-------|-------|----------|--------|
| 1 | GDPR Consent Not Validated | High | Open |
| 2 | Missing Authentication Requirement | Critical | Open |
| 3 | Invalid Employment Types Accepted | Medium | Open |
| 4 | Empty Employment Types Accepted | Medium | Open |
| 5 | Invalid Workplace Types Accepted | Medium | Open |
| 6 | Server Error on Duplicate URL | High | Open |

---

## How to Run Bug Tests

All bugs are marked with `@pytest.mark.xfail` and will show as expected failures when bugs exist:

```bash
cd api_tests
source venv/bin/activate
pytest test_jobs.py -v

# Run only bug-related tests
pytest test_jobs.py -v -m xfail
```

When bugs are fixed, tests will start passing and show as `XPASS` (unexpected pass), indicating the fix is working.
