"""Familietavlen – hjælpetjenester til tavlen.

Home Assistants Google Calendar-integration sender ikke aftalernes farver med og kan ikke
rette aftaler. Disse tjenester bruger integrationens eksisterende Google-login til det:

- familietavle.calendar_colors: aftalernes farve og id fra Google Kalender
- familietavle.save_event: opret eller ret en aftale (også farven)
- familietavle.delete_event: slet en aftale
"""

from __future__ import annotations

from datetime import date, datetime, timedelta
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
API = "https://www.googleapis.com/calendar/v3"
MAX_EVENTS = 1000

_LOGGER = logging.getLogger(__name__)

COLORS_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_ids,
        vol.Required("start_date_time"): cv.datetime,
        vol.Required("end_date_time"): cv.datetime,
        vol.Optional("raw", default=False): cv.boolean,
    }
)

SAVE_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_id,
        vol.Optional("event_id"): cv.string,
        vol.Required("summary"): cv.string,
        vol.Optional("location"): vol.Any(None, cv.string),
        vol.Optional("start_date"): cv.date,
        vol.Optional("end_date"): cv.date,
        vol.Optional("start_date_time"): cv.datetime,
        vol.Optional("end_date_time"): cv.datetime,
        vol.Optional("color_id"): vol.Any(None, cv.string),
        vol.Optional("label_id"): vol.Any(None, cv.string),
    }
)

DELETE_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("event_id"): cv.string,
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
            call.data["raw"],
        )

    async def handle_save(call: ServiceCall) -> ServiceResponse:
        return await _save_event(hass, dict(call.data))

    async def handle_delete(call: ServiceCall) -> None:
        entity_id = call.data["entity_id"]
        session, cal_id, _ = await _calendar(hass, entity_id)
        await _request(
            session, "delete", f"calendars/{quote(cal_id, safe='')}/events/{quote(call.data['event_id'], safe='')}"
        )
        await _refresh(hass, entity_id)

    hass.services.async_register(
        DOMAIN, "calendar_colors", handle_colors, schema=COLORS_SCHEMA, supports_response=SupportsResponse.ONLY
    )
    hass.services.async_register(
        DOMAIN, "save_event", handle_save, schema=SAVE_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(DOMAIN, "delete_event", handle_delete, schema=DELETE_SCHEMA)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Fjern tjenesterne igen."""
    for service in ("calendar_colors", "save_event", "delete_event"):
        hass.services.async_remove(DOMAIN, service)
    return True


def _aware(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=dt_util.get_default_time_zone())


async def _request(
    session: config_entry_oauth2_flow.OAuth2Session, method: str, path: str, json: Any = None, **params: Any
) -> dict:
    kwargs: dict[str, Any] = {"params": params}
    if json is not None:
        kwargs["json"] = json
    resp = await session.async_request(method, f"{API}/{path}", **kwargs)
    if resp.status not in (200, 204):
        text = (await resp.text())[:200]
        raise HomeAssistantError(f"Google Kalender svarede {resp.status}: {text}")
    return {} if resp.status == 204 else await resp.json()


async def _get(session: config_entry_oauth2_flow.OAuth2Session, path: str, **params: Any) -> dict:
    return await _request(session, "get", path, **params)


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


async def _account(hass: HomeAssistant, entry: ConfigEntry) -> tuple:
    """Login-session og kalenderliste for en Google-konto (gemmes et øjeblik)."""
    cache = hass.data.setdefault(DOMAIN, {})
    hit = cache.get(entry.entry_id)
    if hit and hit[2] > dt_util.utcnow():
        session, calendars = hit[0], hit[1]
        await session.async_ensure_token_valid()
        return session, calendars
    impl = await config_entry_oauth2_flow.async_get_config_entry_implementation(hass, entry)
    session = config_entry_oauth2_flow.OAuth2Session(hass, entry, impl)
    await session.async_ensure_token_valid()
    cal_list = await _get(session, "users/me/calendarList", maxResults=250)
    calendars = {c["id"]: c.get("backgroundColor") for c in cal_list.get("items", [])}
    cache[entry.entry_id] = (session, calendars, dt_util.utcnow() + timedelta(minutes=30))
    return session, calendars


async def _calendar(hass: HomeAssistant, entity_id: str, quiet: bool = False) -> tuple:
    """(session, Google-kalender-id) for en calendar.-enhed fra Google-integrationen."""
    ent = er.async_get(hass).async_get(entity_id)
    entry = (
        hass.config_entries.async_get_entry(ent.config_entry_id)
        if ent and ent.platform == "google" and ent.config_entry_id
        else None
    )
    if entry:
        session, calendars = await _account(hass, entry)
        cal_id = _calendar_id(ent.unique_id, calendars)
        if cal_id:
            return session, cal_id, calendars
    if quiet:
        return None, None, {}
    raise HomeAssistantError(f"{entity_id} er ikke en Google-kalender")


async def _labels(hass: HomeAssistant, session: config_entry_oauth2_flow.OAuth2Session, cal_id: str) -> list[dict]:
    """Kalenderens farve-etiketter (Googles navngivne farver, fx "Far" eller "Live2Stream")."""
    cache = hass.data.setdefault(DOMAIN, {}).setdefault("labels", {})
    hit = cache.get(cal_id)
    if hit and hit[1] > dt_util.utcnow():
        return hit[0]
    try:
        cal = await _get(session, f"calendars/{quote(cal_id, safe='')}", fields="labelProperties")
    except HomeAssistantError:
        cal = {}
    labels = [
        {"id": lb.get("id"), "name": (lb.get("name") or "").strip(), "color": lb.get("backgroundColor")}
        for lb in (cal.get("labelProperties") or {}).get("eventLabels", [])
        if lb.get("id")
    ]
    cache[cal_id] = (labels, dt_util.utcnow() + timedelta(minutes=10))
    return labels


async def _refresh(hass: HomeAssistant, entity_id: str) -> None:
    """Få Google-integrationen til at hente kalenderen igen, så ændringen ses med det samme."""
    try:
        await hass.services.async_call(
            "homeassistant", "update_entity", {"entity_id": entity_id}, blocking=True
        )
    except Exception:  # noqa: BLE001 – en manglende opdatering må ikke vælte gemningen
        _LOGGER.debug("Kunne ikke opdatere %s", entity_id)


async def _calendar_colors(
    hass: HomeAssistant, entity_ids: list[str], start: datetime, end: datetime, raw: bool = False
) -> dict[str, Any]:
    """raw=True giver Googles fulde svar – til fejlfinding."""
    out: dict[str, Any] = {}
    for entity_id in entity_ids:
        session, cal_id, calendars = await _calendar(hass, entity_id, quiet=True)
        if not cal_id:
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
                "fields": "items(id,summary,colorId,eventLabelId,start,recurringEventId),nextPageToken",
                "eventLabelVersion": 1,
            }
            if raw:
                del params["fields"]
            if page_token:
                params["pageToken"] = page_token
            data = await _get(session, f"calendars/{quote(cal_id, safe='')}/events", **params)
            if raw:
                events.extend(data.get("items", []))
                break
            for item in data.get("items", []):
                when = item.get("start", {})
                events.append(
                    {
                        "id": item.get("id"),
                        "summary": item.get("summary", ""),
                        "start": when.get("dateTime") or when.get("date"),
                        "color_id": item.get("colorId"),
                        "label": item.get("eventLabelId"),
                        "recurring": bool(item.get("recurringEventId")),
                    }
                )
            page_token = data.get("nextPageToken")
            if not page_token:
                break

        out[entity_id] = {
            "calendar": calendars.get(cal_id),
            "labels": await _labels(hass, session, cal_id),
            "events": events,
        }

    return out


def _when(value: date | datetime) -> dict[str, Any]:
    if isinstance(value, datetime):
        return {"dateTime": _aware(value).isoformat(), "date": None}
    return {"date": value.isoformat(), "dateTime": None}


async def _save_event(hass: HomeAssistant, data: dict[str, Any]) -> dict[str, Any]:
    entity_id = data["entity_id"]
    session, cal_id, _ = await _calendar(hass, entity_id)

    if "start_date_time" in data:
        start, end = data["start_date_time"], data.get("end_date_time") or data["start_date_time"] + timedelta(hours=1)
    elif "start_date" in data:
        start, end = data["start_date"], data.get("end_date") or data["start_date"] + timedelta(days=1)
    else:
        raise HomeAssistantError("Aftalen mangler et tidspunkt")

    body: dict[str, Any] = {"summary": data["summary"], "start": _when(start), "end": _when(end)}
    if "location" in data:
        body["location"] = data["location"] or None
    params: dict[str, Any] = {}
    if "label_id" in data:
        # Googles navngivne farver (etiketter). Med eventLabelVersion=1 ignoreres colorId.
        params["eventLabelVersion"] = 1
        body["eventLabelId"] = data["label_id"] or ""
        if data.get("color_id"):
            body["colorId"] = data["color_id"]
    elif "color_id" in data:
        body["colorId"] = data["color_id"] or None

    path = f"calendars/{quote(cal_id, safe='')}/events"
    if data.get("event_id"):
        event_path = f"{path}/{quote(data['event_id'], safe='')}"
        result = await _request(session, "patch", event_path, json=body, **params)
        if params and "color_id" in data and not data["color_id"]:
            # den gamle farve (colorId) kan kun fjernes uden etiket-tilstand
            result = await _request(session, "patch", event_path, json={"colorId": None})
    else:
        for part in ("start", "end"):  # en ny aftale må ikke have null-felter
            body[part] = {k: v for k, v in body[part].items() if v is not None}
        for key in ("colorId", "location", "eventLabelId"):
            if not body.get(key):
                body.pop(key, None)
        result = await _request(session, "post", path, json=body, **params)

    await _refresh(hass, entity_id)
    return {"id": result.get("id")}
