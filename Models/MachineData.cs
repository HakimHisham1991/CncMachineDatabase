using System.Text.Json.Serialization;

namespace CncMachineDatabase.Models;

public class BuilderData
{
    public List<string> Models { get; set; } = new();
    public Dictionary<string, ModelSpec> Specs { get; set; } = new();

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Logo { get; set; }
}

public class ModelSpec
{
    public string Image { get; set; } = "";
    public Dictionary<string, string> Data { get; set; } = new();
}
