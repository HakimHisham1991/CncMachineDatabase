using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace CncMachineDatabase.Filters;

public class SessionAuthAttribute : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        var isAuthenticated = context.HttpContext.Session.GetString("IsAuthenticated");
        if (isAuthenticated != "true")
        {
            if (context.HttpContext.Request.Path.StartsWithSegments("/api"))
            {
                context.Result = new UnauthorizedResult();
            }
            else
            {
                context.Result = new RedirectToActionResult("Login", "Account", null);
            }
        }
        base.OnActionExecuting(context);
    }
}
