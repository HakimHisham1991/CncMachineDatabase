using System.Text.Json;
using CncMachineDatabase.Models;

namespace CncMachineDatabase.Services;

public class DatabaseService
{
    private readonly string _defaultDataPath;
    private readonly string _userDataPath;
    private readonly string _uploadsPath;
    private readonly ReaderWriterLockSlim _lock = new();
    private Dictionary<string, BuilderData> _database = new();
    private readonly JsonSerializerOptions _jsonOptions;

    public DatabaseService(IWebHostEnvironment env)
    {
        _defaultDataPath = Path.Combine(env.ContentRootPath, "Data", "machine_data.json");
        _userDataPath = Path.Combine(env.ContentRootPath, "Data", "user_data.json");
        _uploadsPath = Path.Combine(env.WebRootPath, "uploads");

        _jsonOptions = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            PropertyNameCaseInsensitive = true,
            WriteIndented = true
        };

        Directory.CreateDirectory(Path.GetDirectoryName(_userDataPath)!);
        Directory.CreateDirectory(_uploadsPath);

        LoadData();
    }

    private void LoadData()
    {
        try
        {
            string? json = null;
            if (File.Exists(_userDataPath))
                json = File.ReadAllText(_userDataPath);
            else if (File.Exists(_defaultDataPath))
                json = File.ReadAllText(_defaultDataPath);

            if (json != null)
                _database = JsonSerializer.Deserialize<Dictionary<string, BuilderData>>(json, _jsonOptions)
                            ?? new Dictionary<string, BuilderData>();
        }
        catch (Exception ex)
        {
            Console.Error.WriteLine($"Error loading database: {ex.Message}");
            _database = new Dictionary<string, BuilderData>();
        }
    }

    public Dictionary<string, BuilderData> GetDatabase()
    {
        _lock.EnterReadLock();
        try
        {
            return DeepCopy(_database);
        }
        finally
        {
            _lock.ExitReadLock();
        }
    }

    public Dictionary<string, BuilderData> GetDefaultDatabase()
    {
        if (!File.Exists(_defaultDataPath))
            return new Dictionary<string, BuilderData>();

        var json = File.ReadAllText(_defaultDataPath);
        return JsonSerializer.Deserialize<Dictionary<string, BuilderData>>(json, _jsonOptions)
               ?? new Dictionary<string, BuilderData>();
    }

    public void SaveDatabase(Dictionary<string, BuilderData> data)
    {
        _lock.EnterWriteLock();
        try
        {
            _database = data;
            var json = JsonSerializer.Serialize(_database, _jsonOptions);
            File.WriteAllText(_userDataPath, json);
        }
        finally
        {
            _lock.ExitWriteLock();
        }
    }

    public Dictionary<string, BuilderData> ReloadFromDefault()
    {
        _lock.EnterWriteLock();
        try
        {
            if (!File.Exists(_defaultDataPath))
                return DeepCopy(_database);

            var json = File.ReadAllText(_defaultDataPath);
            _database = JsonSerializer.Deserialize<Dictionary<string, BuilderData>>(json, _jsonOptions)
                        ?? new Dictionary<string, BuilderData>();

            if (File.Exists(_userDataPath))
            {
                var userJson = File.ReadAllText(_userDataPath);
                var userData = JsonSerializer.Deserialize<Dictionary<string, BuilderData>>(userJson, _jsonOptions);
                if (userData != null)
                {
                    foreach (var kvp in userData)
                    {
                        if (!_database.ContainsKey(kvp.Key))
                            _database[kvp.Key] = kvp.Value;
                    }
                }
            }

            var mergedJson = JsonSerializer.Serialize(_database, _jsonOptions);
            File.WriteAllText(_userDataPath, mergedJson);

            return DeepCopy(_database);
        }
        finally
        {
            _lock.ExitWriteLock();
        }
    }

    public Dictionary<string, BuilderData> ResetAll()
    {
        _lock.EnterWriteLock();
        try
        {
            if (File.Exists(_userDataPath))
                File.Delete(_userDataPath);

            if (File.Exists(_defaultDataPath))
            {
                var json = File.ReadAllText(_defaultDataPath);
                _database = JsonSerializer.Deserialize<Dictionary<string, BuilderData>>(json, _jsonOptions)
                            ?? new Dictionary<string, BuilderData>();
            }
            else
            {
                _database = new Dictionary<string, BuilderData>();
            }

            return DeepCopy(_database);
        }
        finally
        {
            _lock.ExitWriteLock();
        }
    }

    public string SaveUploadedImage(IFormFile file)
    {
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (string.IsNullOrEmpty(ext)) ext = ".png";

        var allowed = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg" };
        if (!allowed.Contains(ext)) ext = ".png";

        var fileName = $"{Guid.NewGuid()}{ext}";
        var filePath = Path.Combine(_uploadsPath, fileName);

        using var stream = new FileStream(filePath, FileMode.Create);
        file.CopyTo(stream);

        return $"/uploads/{fileName}";
    }

    public string ExportDatabase()
    {
        _lock.EnterReadLock();
        try
        {
            var timestamp = DateTime.Now.ToString("yyyyMMdd_HHmmss");
            var fileName = $"user_data_{timestamp}.json";
            var exportPath = Path.Combine(Path.GetDirectoryName(_userDataPath)!, fileName);

            var json = JsonSerializer.Serialize(_database, _jsonOptions);
            File.WriteAllText(exportPath, json);

            return exportPath;
        }
        finally
        {
            _lock.ExitReadLock();
        }
    }

    private Dictionary<string, BuilderData> DeepCopy(Dictionary<string, BuilderData> source)
    {
        var json = JsonSerializer.Serialize(source, _jsonOptions);
        return JsonSerializer.Deserialize<Dictionary<string, BuilderData>>(json, _jsonOptions)
               ?? new Dictionary<string, BuilderData>();
    }
}
