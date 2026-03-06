using CncMachineDatabase.Filters;
using CncMachineDatabase.Models;
using CncMachineDatabase.Services;
using Microsoft.AspNetCore.Mvc;

namespace CncMachineDatabase.Controllers;

[Route("api")]
[SessionAuth]
public class ApiController : Controller
{
    private readonly DatabaseService _db;

    public ApiController(DatabaseService db) => _db = db;

    private bool IsReadonly => HttpContext.Session.GetString("UserRole") != "admin";

    [HttpGet("data")]
    public IActionResult GetData()
    {
        return Json(_db.GetDatabase());
    }

    [HttpGet("role")]
    public IActionResult GetRole()
    {
        return Json(new { role = HttpContext.Session.GetString("UserRole") ?? "viewer" });
    }

    [HttpGet("data/defaults")]
    public IActionResult GetDefaults()
    {
        return Json(_db.GetDefaultDatabase());
    }

    [HttpGet("data/export")]
    public IActionResult ExportData()
    {
        try
        {
            var filePath = _db.ExportDatabase();
            var fileName = Path.GetFileName(filePath);
            var bytes = System.IO.File.ReadAllBytes(filePath);
            return File(bytes, "application/json", fileName);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = $"Export failed: {ex.Message}" });
        }
    }

    [HttpPost("data")]
    public IActionResult SaveData([FromBody] Dictionary<string, BuilderData> data)
    {
        if (IsReadonly)
            return StatusCode(403, new { error = "Read-only access. Editing is not permitted." });

        if (data == null)
            return BadRequest(new { error = "Invalid data" });

        _db.SaveDatabase(data);
        return Ok(new { success = true });
    }

    [HttpPost("data/reload")]
    public IActionResult ReloadData()
    {
        if (IsReadonly)
            return StatusCode(403, new { error = "Read-only access. Editing is not permitted." });

        var data = _db.ReloadFromDefault();
        return Json(data);
    }

    [HttpPost("data/reset")]
    public IActionResult ResetData()
    {
        if (IsReadonly)
            return StatusCode(403, new { error = "Read-only access. Editing is not permitted." });

        var data = _db.ResetAll();
        return Json(data);
    }

    [HttpPost("upload")]
    public IActionResult UploadImage(IFormFile file)
    {
        if (IsReadonly)
            return StatusCode(403, new { error = "Read-only access. Editing is not permitted." });

        if (file == null || file.Length == 0)
            return BadRequest(new { error = "No file provided" });

        if (file.Length > 10 * 1024 * 1024)
            return BadRequest(new { error = "File too large (max 10MB)" });

        try
        {
            var path = _db.SaveUploadedImage(file);
            return Ok(new { path });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = $"Upload failed: {ex.Message}" });
        }
    }
}
