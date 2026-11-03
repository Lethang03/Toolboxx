"""Compatibility helpers for the retired commercial quota subsystem.

The billing schema remains installed to preserve historical records and migration
state. Runtime resource authorization must use RBAC and technical safety controls,
not subscription tiers.
"""


def check_quota(org, resource_type: str, delta: int = 1):
    """Allow business operations regardless of legacy plan data."""
    return True, {
        'resource': resource_type,
        'delta': delta,
        'commercial_quota_enforced': False,
    }
