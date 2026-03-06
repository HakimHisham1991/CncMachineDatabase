using CncMachineDatabase.Models;
using Microsoft.AspNetCore.Mvc;

namespace CncMachineDatabase.Controllers;

public class AccountController : Controller
{
    private static readonly Dictionary<string, (string Password, string Role)> Users = new()
    {
        ["admin"] = ("abc12345", "admin"),
        ["user"]  = ("abc12345", "viewer")
    };

    [HttpGet]
    public IActionResult Login()
    {
        if (HttpContext.Session.GetString("IsAuthenticated") == "true")
            return RedirectToAction("Index", "Home");

        return View(new LoginViewModel());
    }

    [HttpPost]
    public IActionResult Login(LoginViewModel model)
    {
        if (Users.TryGetValue(model.Username ?? "", out var entry) && entry.Password == model.Password)
        {
            HttpContext.Session.SetString("IsAuthenticated", "true");
            HttpContext.Session.SetString("Username", model.Username!);
            HttpContext.Session.SetString("UserRole", entry.Role);
            return RedirectToAction("Index", "Home");
        }

        model.ErrorMessage = "Invalid username or password.";
        model.Password = "";
        return View(model);
    }

    public IActionResult Logout()
    {
        HttpContext.Session.Clear();
        return RedirectToAction("Login");
    }
}
