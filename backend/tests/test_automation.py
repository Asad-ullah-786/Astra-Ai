from app.services import automation


def test_control_panel_uses_the_allowlisted_windows_executable(monkeypatch):
    expected = r"C:\Windows\System32\control.exe"
    monkeypatch.setattr(automation.shutil, "which", lambda executable: expected if executable == "control" else None)

    assert automation._application_path("control_panel") == expected


def test_control_panel_is_reported_as_available_on_windows(monkeypatch, tmp_path):
    expected = r"C:\Windows\System32\control.exe"
    monkeypatch.setattr(automation.sys, "platform", "win32")
    monkeypatch.setattr(automation.shutil, "which", lambda executable: expected if executable == "control" else None)
    for variable in ("LOCALAPPDATA", "PROGRAMFILES", "PROGRAMFILES(X86)", "WINDIR"):
        monkeypatch.setenv(variable, str(tmp_path))

    assert automation.available_applications() == ["settings", "control_panel"]


def test_unknown_application_is_not_launchable():
    try:
        automation._application_path("powershell")
    except automation.AutomationError as error:
        assert str(error) == "Choose an application from the approved list."
    else:
        raise AssertionError("Unexpected application was accepted.")
