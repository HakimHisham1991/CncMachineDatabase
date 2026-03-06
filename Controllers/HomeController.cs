using CncMachineDatabase.Filters;
using Microsoft.AspNetCore.Mvc;

namespace CncMachineDatabase.Controllers;

[SessionAuth]
public class HomeController : Controller
{
    public IActionResult Index()
    {
        return View();
    }
}
