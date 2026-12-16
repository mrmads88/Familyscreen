"""Opsætning af Familietavlen i Home Assistant (ingen felter – den skal bare tilføjes)."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from . import DOMAIN


class FamilietavleConfigFlow(ConfigFlow, domain=DOMAIN):
    """Tilføj Familietavlen."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        if user_input is None:
            return self.async_show_form(step_id="user")
        return self.async_create_entry(title="Familietavlen", data={})
