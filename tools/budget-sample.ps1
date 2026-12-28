# Windows hardware usage for Electron application PIDs, excluding the probe.
param([string]$Ids,[int]$Count=4)
$ErrorActionPreference='Stop'
$pidsWanted=$Ids.Split(',') | ForEach-Object { [int]$_ }
$gpu=$true
$keys='\GPU Process Memory(*)\Dedicated Usage','\GPU Process Memory(*)\Shared Usage','\GPU Engine(*)\Utilization Percentage'
function Sample-GameProcesses {
 $pr=Get-Process -Id $pidsWanted -ErrorAction SilentlyContinue
 if(!$pr){throw 'Game exited'}
 [pscustomobject]@{
  ws=($pr | Measure-Object WorkingSet64 -Sum).Sum
  commit=($pr | Measure-Object PrivateMemorySize64 -Sum).Sum
  cpu=($pr | Measure-Object CPU -Sum).Sum
  stamp=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
 }
}
$first=Sample-GameProcesses
$prev=$first
for($i=0; $i -lt $Count; $i++){
 $ded=$null;$shared=$null;$busy=$null
 if($gpu){
  try{
   $s=(Get-Counter -Counter $keys -ErrorAction SilentlyContinue).CounterSamples | Where-Object {
    $_.InstanceName -match '^pid_(\d+)_' -and [int]$Matches[1] -in $pidsWanted -and $_.Status -in 0,1
   }
   $d=$s | Where-Object Path -like '*\dedicated usage'
   $m=$s | Where-Object Path -like '*\shared usage'
   $util=$s | Where-Object InstanceName -like '*_engtype_3D'
   if($d){$ded=($d | Measure-Object CookedValue -Sum).Sum}
   if($m){$shared=($m | Measure-Object CookedValue -Sum).Sum}
   if($util){
    $busy=($util | Group-Object { $_.InstanceName -replace '^pid_\d+_','' } | ForEach-Object {
     ($_.Group | Measure-Object CookedValue -Sum).Sum
    } | Measure-Object -Maximum).Maximum
   }
  }catch{$gpu=$false}
 }
 if(!$gpu){Start-Sleep -Milliseconds 1000}
 $pr=Sample-GameProcesses
 [pscustomobject]@{
  ms=$pr.stamp-$prev.stamp
  ws=$pr.ws;commit=$pr.commit;dedicated=$ded;shared=$shared;gpu3d=$busy
  cpuSeconds=$pr.cpu-$prev.cpu
 } | ConvertTo-Json -Compress
 $prev=$pr
}
