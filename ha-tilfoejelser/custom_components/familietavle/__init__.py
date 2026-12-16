"""Familietavlen – hjælpetjenester til tavlen.

familietavle.calendar_colors henter farverne fra Google Kalender (både aftalernes egne
farver og kalenderens farve) via Google Calendar-integrationens eksisterende login.
Home Assistants kalender-API sender ikke farverne med, så tavlen spørger her i stedet.
"""

from __future__ import annotations

from datetime import datetime
import logging
from typing import Any
from urllib.parse import quote

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_entry_oauth2_flow, entity_registry as er
import homeassistant.helpers.config_validation as cv
from homeassistant.util import dt as dt_util

DOMAIN = "familietavle"
SERVICE_COLORS = "calendar_colors"
API = "https://www.googleapis.com/calendar/v3"
MAX_EVENTS = 1000

_LOGGER = logging.getLogger(__name__)

COLORS_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_ids,
        vol.Required("start_date_time"): cv.datetime,
        vol.Required("end_date_time"): cv.datetime,
    }
)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Registrér tjenesterne."""

    async def handle_colors(call: ServiceCall) -> ServiceResponse:
        return await _calendar_colors(
            hass,
            call.data["entity_id"],
            _aware(call.data["start_date_time"]),
            _aware(call.data["end_date_time"]),
        )

    hass.services.async_register(
        DOMAIN,
        SERVICE_COLORS,
        handle_colors,
        schema=COLORS_SCHEMA,
        supports_response=SupportsResponse.ONLY,
    )
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Fjern tjenesterne igen."""
    hass.services.async_remove(DOMAIN, SERVICE_COLORS)
    return True


def _aware(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=dt_util.get_default_time_zone())


async def _get(session: config_entry_oauth2_flow.OAuth2Session, path: str, **params: Any) -> dict:
    resp = await session.async_request("get", f"{API}/{path}", params=params)
    if resp.status != 200:
        raise HomeAssistantError(f"Google Kalender svarede {resp.status}")
    return await resp.json()


def _calendar_id(unique_id: str, calendars: dict[str, str | None]) -> str | None:
    """Find kalender-id ud fra Google-integrationens unique_id ("<konto>-<kalender-id>[-filter]")."""
    hits = [
        c
        for c in calendars
        if unique_id == c
        or unique_id.startswith(c + "-")
        or unique_id.endswith("-" + c)
        or f"-{c}-" in unique_id
    ]
    return max(hits, key=len) if hits else None


async def _calendar_colors(
    hass: HomeAssistant, entity_ids: list[str], start: datetime, end: datetime
) -> dict[str, Any]:
    registry = er.async_get(hass)
    accounts: dict[str, tuple] = {}
    out: dict[str, Any] = {}

    for entity_id in entity_ids:
        ent = registry.async_get(entity_id)
        if not ent or ent.platform != "google" or not ent.config_entry_id:
            continue
        entry = hass.config_entries.async_get_entry(ent.config_entry_id)
        if not entry:
            continue

        if entry.entry_id not in accounts:
            impl = await config_entry_oauth2_flow.async_get_config_entry_implementation(hass, entry)
            session = config_entry_oauth2_flow.OAuth2Session(hass, entry, impl)
            await session.async_ensure_token_valid()
            cal_list = await _get(session, "users/me/calendarList", maxResults=250)
            calendars = {c["id"]: c.get("backgroundColor") for c in cal_list.get("items", [])}
            accounts[entry.entry_id] = (session, calendars)
        session, calendars = accounts[entry.entry_id]

        cal_id = _calendar_id(ent.unique_id, calendars)
        if not cal_id:
            _LOGGER.debug("Fandt ikke Google-kalenderen for %s", entity_id)
            continue

        events: list[dict[str, Any]] = []
        page_token = None
        while len(events) < MAX_EVENTS:
            params: dict[str, Any] = {
                "timeMin": start.isoformat(),
                "timeMax": end.isoformat(),
                "singleEvents": "true",
                "maxResults": 250,
                "timeZone": hass.config.time_zone,
                "fields": "items(summary,colorId,start),nextPageToken",
            }
            if page_token:
                params["pageToken"] = page_token
            data = await _get(session, f"calendars/{quote(cal_id, safe='')}/events", **params)
            for item in data.get("items", []):
                when = item.get("start", {})
                events.append(
                    {
                        "summary": item.get("summary", ""),
                        "start": when.get("dateTime") or when.get("date"),
                        "color_id": item.get("colorId"),
                    }
                )
            page_token = data.get("nextPageToken")
            if not page_token:
                break

        out[entity_id] = {"calendar": calendars.get(cal_id), "events": events}

    return out
