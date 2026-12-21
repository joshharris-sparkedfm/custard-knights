# Local, read-only report. Only project the game's own records and selected Windows fault fields.
[CmdletBinding()]
param([ValidateRange(1,90)][int]$Days=14)
$after=[DateTime]::UtcNow.AddDays(-$Days)
$log=Join-Path $env:APPDATA 'Custard Knights\renderer-faults.jsonl'
$badRows=0
$renderer=@(
    if(Test-Path -LiteralPath $log -PathType Leaf){
        foreach($line in (Get-Content -LiteralPath $log -Tail 10 -Encoding UTF8)){
            if([string]::IsNullOrWhiteSpace($line)){ continue }
            try{
                $row=ConvertFrom-Json -InputObject $line -ErrorAction Stop
                $utc=([DateTimeOffset]$row.time).UtcDateTime
                if($utc -ge $after){
                    [PSCustomObject]@{utc=$utc.ToString('o');version=[string]$row.version;reason=[string]$row.reason;exitCode=[int]$row.exitCode;context=($row.context | Select-Object room,mode,scene,actors,renderer,outfits,seconds,ageMs)}
                }
            }catch{ $badRows++ }
        }
    }
)
$status='ok'
$events=@(
    try{
        $filter=@{LogName='Application';Id=1000,1002;StartTime=$after.ToLocalTime()}
        foreach($entry in (Get-WinEvent -FilterHashtable $filter -ErrorAction Stop)){
            if($entry.ProviderName -notin 'Application Error','Application Hang'){ continue }
            $fields=@{}
            foreach($field in ([xml]$entry.ToXml()).Event.EventData.Data){
                if($field.Name){ $fields[$field.Name]=$field.InnerText }
            }
            if($fields.AppName -ne 'Custard Knights.exe'){ continue }
            [PSCustomObject]@{
                utc=$entry.TimeCreated.ToUniversalTime().ToString('o')
                eventId=$entry.Id
                version=$fields.AppVersion
                module=[IO.Path]::GetFileName([string]$fields.ModuleName)
                exception=$fields.ExceptionCode
                offset=$fields.FaultingOffset
            }
        }
    }catch{
        if($_.FullyQualifiedErrorId -notlike 'NoMatchingEventsFound*'){ $status='unavailable' }
    }
)
[PSCustomObject]@{
    sinceUtc=$after.ToString('o')
    rendererFilePresent=(Test-Path -LiteralPath $log -PathType Leaf)
    malformedRows=$badRows
    renderer=$renderer
    windowsLog=$status
    windows=$events
} | ConvertTo-Json -Depth 4
