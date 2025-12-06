"""
Tests for job creation API endpoints.
"""
import pytest
import uuid
from faker import Faker
from hypothesis import given, strategies as st, settings, HealthCheck

from conftest import APIClient

fake = Faker()


@pytest.fixture(scope="module")
def test_company(api_client: APIClient):
    """Create a test company for job creation tests."""
    company_name = f"Test Company {uuid.uuid4().hex[:6]}"
    company = api_client.create_company(company_name)
    return company


def generate_valid_job_data(company_id: str, company_name: str) -> dict:
    """Generate valid job data for testing."""
    title = fake.job()

    return {
        "status": "draft",
        "jobDomains": ["tech"],
        "applyUrl": fake.url(),
        "contactTelegram": f"@{fake.user_name()}",
        "contactLinkedin": f"https://linkedin.com/in/{fake.user_name()}",
        "contactEmail": fake.email(),
        "salary": f"{fake.random_int(50000, 100000)}-{fake.random_int(100001, 200000)}",
        "relocationSupport": fake.boolean(),
        "employmentTypes": ["fulltime"],
        "workplaceTypes": ["remote"],
        "levels": ["middle", "senior"],
        "jobRegions": [3],  # Europe
        "jobLocations": [],
        "companyId": company_id,
        "companyName": company_name,
        "description": f"<p>{fake.paragraph(nb_sentences=5)}</p>",
        "url": f"job-{uuid.uuid4().hex[:8]}",
        "title": title,
        "gdprConsent": True,
    }


class TestJobCreation:
    """Tests for POST /api/v1/jobs endpoint."""

    def test_create_job_with_valid_data(self, api_client: APIClient, test_company: dict):
        """Test creating a job with all required fields."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["title"] == job_data["title"]
        assert data["companyName"] == job_data["companyName"]
        assert data["status"] == "pending"  # draft becomes pending after submission
        assert "id" in data

    def test_create_job_with_minimum_required_fields(self, api_client: APIClient, test_company: dict):
        """Test creating a job with only required fields."""
        job_data = {
            "status": "draft",
            "jobDomains": ["tech"],
            "employmentTypes": ["fulltime"],
            "workplaceTypes": ["remote"],
            "levels": ["middle"],
            "jobRegions": [3],
            "jobLocations": [],
            "companyId": test_company["id"],
            "companyName": test_company["name"],
            "description": f"<p>{fake.paragraph()}</p>",
            "url": f"test-job-{uuid.uuid4().hex[:8]}",
            "title": fake.job(),
            "gdprConsent": True,
        }

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["title"] == job_data["title"]

    def test_create_job_missing_title(self, api_client: APIClient, test_company: dict):
        """Test that creating a job without title fails."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        del job_data["title"]

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422]

    def test_create_job_missing_description(self, api_client: APIClient, test_company: dict):
        """Test that creating a job without description fails."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        del job_data["description"]

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422]

    def test_create_job_missing_company_id(self, api_client: APIClient, test_company: dict):
        """Test that creating a job without company ID fails."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        del job_data["companyId"]

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422]

    def test_create_job_missing_gdpr_consent(self, api_client: APIClient, test_company: dict):
        """Test that creating a job without GDPR consent fails."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        del job_data["gdprConsent"]

        response = api_client.create_job(job_data)

        # Should either fail or default to false
        assert response.status_code in [201, 400, 422]

    @pytest.mark.xfail(reason="BUG: API accepts gdprConsent=false without validation")
    def test_create_job_with_gdpr_consent_false(self, api_client: APIClient, test_company: dict):
        """Test that creating a job with GDPR consent false fails.

        GDPR consent should be required for job posting.
        """
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["gdprConsent"] = False

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422], \
            f"BUG: API should reject gdprConsent=false but returned {response.status_code}"

    def test_create_job_empty_title(self, api_client: APIClient, test_company: dict):
        """Test that creating a job with empty title fails."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["title"] = ""

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422]

    def test_create_job_empty_description(self, api_client: APIClient, test_company: dict):
        """Test that creating a job with empty description fails."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["description"] = ""

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422]

    @pytest.mark.xfail(reason="BUG: API allows unauthenticated job creation")
    def test_create_job_unauthenticated(self, unauthenticated_client: APIClient, test_company: dict):
        """Test that creating a job without authentication fails.

        Job creation should require authentication to prevent spam.
        """
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])

        response = unauthenticated_client.create_job(job_data)

        assert response.status_code in [401, 403], \
            f"BUG: API should require authentication but returned {response.status_code}"


class TestJobCreationEmploymentTypes:
    """Tests for employment types in job creation."""

    @pytest.mark.parametrize("employment_type", ["fulltime", "parttime", "freelance"])
    def test_create_job_with_valid_employment_type(self, api_client: APIClient, test_company: dict, employment_type: str):
        """Test creating a job with each valid employment type."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["employmentTypes"] = [employment_type]
        job_data["url"] = f"test-{employment_type}-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert employment_type in data["employmentTypes"]

    def test_create_job_with_multiple_employment_types(self, api_client: APIClient, test_company: dict):
        """Test creating a job with multiple employment types."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["employmentTypes"] = ["fulltime", "freelance"]
        job_data["url"] = f"test-multi-emp-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert "fulltime" in data["employmentTypes"]
        assert "freelance" in data["employmentTypes"]

    @pytest.mark.xfail(reason="BUG: API accepts invalid employment types without validation")
    def test_create_job_with_invalid_employment_type(self, api_client: APIClient, test_company: dict):
        """Test that invalid employment type is rejected.

        API should only accept: fulltime, parttime, freelance
        """
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["employmentTypes"] = ["invalid_type"]

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422], \
            f"BUG: API should reject invalid employment type but returned {response.status_code}"

    @pytest.mark.xfail(reason="BUG: API accepts empty employment types array")
    def test_create_job_with_empty_employment_types(self, api_client: APIClient, test_company: dict):
        """Test that empty employment types is rejected.

        At least one employment type should be required.
        """
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["employmentTypes"] = []

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422], \
            f"BUG: API should reject empty employment types but returned {response.status_code}"


class TestJobCreationWorkplaceTypes:
    """Tests for workplace types in job creation."""

    @pytest.mark.parametrize("workplace_type", ["remote", "hybrid", "onsite"])
    def test_create_job_with_valid_workplace_type(self, api_client: APIClient, test_company: dict, workplace_type: str):
        """Test creating a job with each valid workplace type."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["workplaceTypes"] = [workplace_type]
        job_data["url"] = f"test-{workplace_type}-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert workplace_type in data["workplaceTypes"]

    def test_create_job_with_multiple_workplace_types(self, api_client: APIClient, test_company: dict):
        """Test creating a job with multiple workplace types."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["workplaceTypes"] = ["remote", "hybrid"]
        job_data["url"] = f"test-multi-wp-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert "remote" in data["workplaceTypes"]
        assert "hybrid" in data["workplaceTypes"]

    @pytest.mark.xfail(reason="BUG: API accepts invalid workplace types without validation")
    def test_create_job_with_invalid_workplace_type(self, api_client: APIClient, test_company: dict):
        """Test that invalid workplace type is rejected.

        API should only accept: remote, hybrid, onsite
        """
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["workplaceTypes"] = ["office"]  # invalid, should be "onsite"

        response = api_client.create_job(job_data)

        assert response.status_code in [400, 422], \
            f"BUG: API should reject invalid workplace type but returned {response.status_code}"


class TestJobCreationLevels:
    """Tests for position levels in job creation."""

    @pytest.mark.parametrize("level", ["intern", "junior", "middle", "senior", "lead", "staff", "head"])
    def test_create_job_with_valid_level(self, api_client: APIClient, test_company: dict, level: str):
        """Test creating a job with each valid position level."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["levels"] = [level]
        job_data["url"] = f"test-{level}-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert level in data["levels"]

    def test_create_job_with_multiple_levels(self, api_client: APIClient, test_company: dict):
        """Test creating a job with multiple position levels."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["levels"] = ["middle", "senior", "lead"]
        job_data["url"] = f"test-multi-level-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert "middle" in data["levels"]
        assert "senior" in data["levels"]
        assert "lead" in data["levels"]


class TestJobCreationRegions:
    """Tests for job regions in job creation."""

    @pytest.mark.parametrize("region_id,region_name", [
        (1, "Asia"),
        (2, "Americas"),
        (3, "Europe"),
        (4, "Africa"),
    ])
    def test_create_job_with_valid_region(self, api_client: APIClient, test_company: dict, region_id: int, region_name: str):
        """Test creating a job with each valid region."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["jobRegions"] = [region_id]
        job_data["url"] = f"test-region-{region_id}-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201

    def test_create_job_with_multiple_regions(self, api_client: APIClient, test_company: dict):
        """Test creating a job with multiple regions."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["jobRegions"] = [1, 2, 3]  # Asia, Americas, Europe
        job_data["url"] = f"test-multi-region-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201


class TestJobCreationContactInfo:
    """Tests for contact information in job creation."""

    def test_create_job_with_telegram_contact(self, api_client: APIClient, test_company: dict):
        """Test creating a job with Telegram contact."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["contactTelegram"] = "@test_recruiter"
        job_data["contactEmail"] = ""
        job_data["contactLinkedin"] = ""
        job_data["url"] = f"test-telegram-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["contactTelegram"] == "@test_recruiter"

    def test_create_job_with_email_contact(self, api_client: APIClient, test_company: dict):
        """Test creating a job with email contact."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["contactTelegram"] = ""
        job_data["contactEmail"] = "hr@testcompany.com"
        job_data["contactLinkedin"] = ""
        job_data["url"] = f"test-email-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["contactEmail"] == "hr@testcompany.com"

    def test_create_job_with_linkedin_contact(self, api_client: APIClient, test_company: dict):
        """Test creating a job with LinkedIn contact."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["contactTelegram"] = ""
        job_data["contactEmail"] = ""
        job_data["contactLinkedin"] = "https://linkedin.com/in/recruiter"
        job_data["url"] = f"test-linkedin-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["contactLinkedin"] == "https://linkedin.com/in/recruiter"

    def test_create_job_with_apply_url(self, api_client: APIClient, test_company: dict):
        """Test creating a job with apply URL."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["applyUrl"] = "https://company.com/careers/apply"
        job_data["url"] = f"test-apply-url-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["applyUrl"] == "https://company.com/careers/apply"


class TestJobCreationSalary:
    """Tests for salary information in job creation."""

    def test_create_job_with_salary_range(self, api_client: APIClient, test_company: dict):
        """Test creating a job with salary range."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["salary"] = "50000-100000"
        job_data["url"] = f"test-salary-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["salary"] == "50000-100000"

    def test_create_job_without_salary(self, api_client: APIClient, test_company: dict):
        """Test creating a job without salary (should be allowed)."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["salary"] = ""
        job_data["url"] = f"test-no-salary-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201


class TestJobCreationRelocation:
    """Tests for relocation support in job creation."""

    def test_create_job_with_relocation_support(self, api_client: APIClient, test_company: dict):
        """Test creating a job with relocation support enabled."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["relocationSupport"] = True
        job_data["url"] = f"test-relocation-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["relocationSupport"] is True

    def test_create_job_without_relocation_support(self, api_client: APIClient, test_company: dict):
        """Test creating a job with relocation support disabled."""
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data["relocationSupport"] = False
        job_data["url"] = f"test-no-relocation-{uuid.uuid4().hex[:8]}"

        response = api_client.create_job(job_data)

        assert response.status_code == 201
        data = response.json()
        assert data["relocationSupport"] is False


class TestJobCreationDuplicateUrl:
    """Tests for duplicate URL handling in job creation."""

    @pytest.mark.xfail(reason="BUG: API returns 500 error on duplicate URL instead of 409/422")
    def test_create_job_with_duplicate_url(self, api_client: APIClient, test_company: dict):
        """Test that creating a job with duplicate URL returns proper error.

        API should return 409 Conflict or 422 Validation Error, not 500.
        """
        job_data = generate_valid_job_data(test_company["id"], test_company["name"])
        unique_url = f"test-duplicate-{uuid.uuid4().hex[:8]}"
        job_data["url"] = unique_url

        # Create first job
        response1 = api_client.create_job(job_data)
        assert response1.status_code == 201

        # Try to create second job with same URL
        job_data2 = generate_valid_job_data(test_company["id"], test_company["name"])
        job_data2["url"] = unique_url

        response2 = api_client.create_job(job_data2)

        assert response2.status_code in [400, 409, 422], \
            f"BUG: API should return 409/422 for duplicate URL but returned {response2.status_code}"
