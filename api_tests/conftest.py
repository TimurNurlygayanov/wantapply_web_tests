"""
Pytest configuration and fixtures for WantApply API tests.
"""
import os
import pytest
import requests
from typing import Generator


# API Configuration
BASE_URL = "https://wantapply.com"
API_URL = "https://api.wantapply.com/api/v1"

# Test credentials from environment variables
TEST_EMAIL = os.environ.get("WANTAPPLY_TEST_EMAIL", "")
TEST_PASSWORD = os.environ.get("WANTAPPLY_TEST_PASSWORD", "")


class APIClient:
    """API client for WantApply backend."""

    def __init__(self):
        self.session = requests.Session()
        self.base_url = BASE_URL
        self.api_url = API_URL
        self.token = None
        self.refresh_token = None
        self.user = None

        # Required headers for cross-origin API requests
        self.session.headers.update({
            "Origin": "https://wantapply.com",
            "Referer": "https://wantapply.com/",
        })

    def login(self, email: str, password: str) -> dict:
        """Login and get authentication tokens."""
        # First check email
        check_response = self.session.post(
            f"{self.base_url}/api/auth/check-email",
            json={"email": email}
        )
        check_response.raise_for_status()

        # Then login
        login_response = self.session.post(
            f"{self.base_url}/api/auth/login",
            json={"email": email, "password": password}
        )
        login_response.raise_for_status()

        data = login_response.json()
        self.token = data.get("token")
        self.refresh_token = data.get("refreshToken")
        self.user = data.get("user")

        # Set authorization header for future requests
        self.session.headers.update({
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        })

        return data

    def get_me(self) -> dict:
        """Get current user info."""
        response = self.session.get(f"{self.base_url}/api/auth/me")
        response.raise_for_status()
        return response.json()

    # Company endpoints
    def create_company(self, name: str, website: str = "", is_verified: bool = False) -> dict:
        """Create a new company."""
        response = self.session.post(
            f"{self.api_url}/companies",
            json={
                "name": name,
                "isVerified": is_verified,
                "website": website
            }
        )
        response.raise_for_status()
        return response.json()

    def get_companies(self, page: int = 1, limit: int = 20) -> dict:
        """Get list of companies."""
        response = self.session.get(
            f"{self.api_url}/companies",
            params={"page": page, "limit": limit}
        )
        response.raise_for_status()
        return response.json()

    # Job endpoints
    def create_job(self, job_data: dict) -> dict:
        """Create a new job posting."""
        response = self.session.post(
            f"{self.api_url}/jobs",
            json=job_data
        )
        return response

    def get_jobs(self, page: int = 1, limit: int = 20, filters: dict = None) -> dict:
        """Get list of jobs."""
        params = {"page": page, "limit": limit}
        if filters:
            import json
            params["filters"] = json.dumps(filters)
        response = self.session.get(f"{self.api_url}/jobs", params=params)
        response.raise_for_status()
        return response.json()

    def get_job(self, job_id: str) -> dict:
        """Get a specific job by ID."""
        response = self.session.get(f"{self.api_url}/jobs/{job_id}")
        response.raise_for_status()
        return response.json()

    def update_job(self, job_id: str, job_data: dict) -> dict:
        """Update an existing job."""
        response = self.session.patch(
            f"{self.api_url}/jobs/{job_id}",
            json=job_data
        )
        response.raise_for_status()
        return response.json()

    def delete_job(self, job_id: str) -> requests.Response:
        """Delete a job."""
        response = self.session.delete(f"{self.api_url}/jobs/{job_id}")
        return response

    # Reference data endpoints
    def get_countries(self, page: int = 1, limit: int = 250) -> dict:
        """Get list of countries."""
        import json
        filters = {"name": "", "enabled": True}
        response = self.session.get(
            f"{self.api_url}/countries",
            params={"page": page, "limit": limit, "filters": json.dumps(filters)}
        )
        response.raise_for_status()
        return response.json()

    def get_regions(self, page: int = 1, limit: int = 250) -> dict:
        """Get list of regions."""
        import json
        filters = {"name": "", "enabled": True}
        response = self.session.get(
            f"{self.api_url}/regions",
            params={"page": page, "limit": limit, "filters": json.dumps(filters)}
        )
        response.raise_for_status()
        return response.json()

    def get_available_locations(self) -> dict:
        """Get available job locations."""
        response = self.session.get(f"{self.api_url}/jobs/available-locations")
        response.raise_for_status()
        return response.json()


@pytest.fixture(scope="session")
def api_client() -> Generator[APIClient, None, None]:
    """Create an authenticated API client for tests."""
    client = APIClient()
    client.login(TEST_EMAIL, TEST_PASSWORD)
    yield client


@pytest.fixture(scope="session")
def unauthenticated_client() -> Generator[APIClient, None, None]:
    """Create an unauthenticated API client for tests."""
    client = APIClient()
    yield client
