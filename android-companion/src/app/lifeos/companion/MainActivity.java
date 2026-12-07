package app.lifeos.companion;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.AppOpsManager;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.AggregationType;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.WeightRecord;
import android.os.Bundle;
import android.os.OutcomeReceiver;
import android.os.Process;
import android.provider.Settings;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public class MainActivity extends Activity {
 private static final String STEPS="android.permission.health.READ_STEPS", SLEEP="android.permission.health.READ_SLEEP", WEIGHT="android.permission.health.READ_WEIGHT";
 private static final int SAVE=10;
 private String pendingExport;
 private TextView status;
 private Button todayButton,yesterdayButton;
 @Override public void onCreate(Bundle state){
  super.onCreate(state); if(state!=null)pendingExport=state.getString("pendingExport");
  LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(32,48,32,32);
  TextView title=new TextView(this);title.setText("LifeOS Companion");title.setTextSize(28);root.addView(title);
  TextView info=new TextView(this);info.setText("Read-only device statistics. Grant the permissions you want, then export a daily JSON file to import into LifeOS → Personal metrics. No automatic uploads.");info.setTextSize(16);root.addView(info);
  button(root,"Allow Health Connect readings",()->requestPermissions(new String[]{STEPS,SLEEP,WEIGHT},1));
  button(root,"Allow app usage access",()->startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)));
  todayButton=button(root,"Export today",()->exportDay(LocalDate.now()));
  yesterdayButton=button(root,"Export yesterday",()->exportDay(LocalDate.now().minusDays(1)));
  button(root,"Privacy policy",()->startActivity(new Intent(this,PrivacyActivity.class)));
  status=new TextView(this);status.setTextSize(15);root.addView(status);
  ScrollView scroll=new ScrollView(this);scroll.addView(root);setContentView(scroll);
 }
 private Button button(LinearLayout root,String label,Runnable action){Button b=new Button(this);b.setText(label);b.setOnClickListener(v->action.run());root.addView(b);return b;}
 private boolean allowed(String permission){return checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;}
 private boolean usageAllowed(){AppOpsManager m=getSystemService(AppOpsManager.class);return m.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,Process.myUid(),getPackageName())==AppOpsManager.MODE_ALLOWED;}
 @Override protected void onResume(){super.onResume();if(status!=null)status.setText("Health: "+(allowed(STEPS)?"steps ✓ ":"")+(allowed(SLEEP)?"sleep ✓ ":"")+(allowed(WEIGHT)?"weight ✓ ":"")+"\nApp usage: "+(usageAllowed()?"allowed":"not allowed"));}
 private void exportDay(LocalDate day){todayButton.setEnabled(false);yesterdayButton.setEnabled(false);status.setText("Reading selected day…");new Thread(()->{
  try{JSONArray snapshots=new JSONArray();ZoneId zone=ZoneId.systemDefault();Instant start=day.atStartOfDay(zone).toInstant();Instant midnight=day.plusDays(1).atStartOfDay(zone).toInstant();Instant end=midnight.isAfter(Instant.now())?Instant.now():midnight;
   JSONObject health=readHealth(day,start,end);if(health.length()>2)snapshots.put(health);
   if(usageAllowed())snapshots.put(readUsage(day,start,end));
   if(snapshots.length()==0)throw new IllegalStateException("No readings available. Check permissions and Health Connect sources.");
   String json=snapshots.toString(2);runOnUiThread(()->{status.setText("Review export: "+snapshots.length()+" snapshot(s). Save a file to import into LifeOS.");new AlertDialog.Builder(this).setTitle("Save daily metrics?").setMessage("Only the selected day's available health readings and app usage totals will be saved. Check the file before importing it.").setNegativeButton("Cancel",null).setPositiveButton("Save file",(d,w)->{pendingExport=json;Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);intent.setType("application/json");intent.addCategory(Intent.CATEGORY_OPENABLE);intent.putExtra(Intent.EXTRA_TITLE,"lifeos-android-"+day+".json");startActivityForResult(intent,SAVE);}).show();});
  }catch(Exception e){runOnUiThread(()->status.setText("Could not read data: "+e.getMessage()));}finally{runOnUiThread(()->{todayButton.setEnabled(true);yesterdayButton.setEnabled(true);});}
 }).start();}
 private JSONObject readHealth(LocalDate day,Instant start,Instant end)throws Exception{
  JSONObject result=new JSONObject().put("source","health").put("date",day.toString());HealthConnectManager manager=getSystemService(HealthConnectManager.class);if(manager==null)return result;
  TimeInstantRangeFilter range=new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build();
  if(allowed(STEPS)){Long steps=aggregate(manager,range,StepsRecord.STEPS_COUNT_TOTAL);if(steps!=null)result.put("steps",steps);}
  if(allowed(SLEEP)){Long duration=aggregate(manager,range,SleepSessionRecord.SLEEP_DURATION_TOTAL);if(duration!=null)result.put("sleepMinutes",Math.min(1440,duration/60000));}
  if(allowed(WEIGHT)){CompletableFuture<ReadRecordsResponse<WeightRecord>> f=new CompletableFuture<>();manager.readRecords(new ReadRecordsRequestUsingFilters.Builder<>(WeightRecord.class).setTimeRangeFilter(range).setPageSize(1000).build(),getMainExecutor(),new OutcomeReceiver<ReadRecordsResponse<WeightRecord>,HealthConnectException>(){public void onResult(ReadRecordsResponse<WeightRecord> r){f.complete(r);}public void onError(HealthConnectException e){f.completeExceptionally(e);}});WeightRecord last=f.get(20,TimeUnit.SECONDS).getRecords().stream().max(Comparator.comparing(WeightRecord::getTime)).orElse(null);if(last!=null)result.put("weightKg",last.getWeight().getInGrams()/1000.0);}
  return result;
 }
 private Long aggregate(HealthConnectManager manager,TimeInstantRangeFilter range,AggregationType<Long> metric)throws Exception{
  CompletableFuture<AggregateRecordsResponse<Long>> f=new CompletableFuture<>();manager.aggregate(new AggregateRecordsRequest.Builder<Long>(range).addAggregationType(metric).build(),getMainExecutor(),new OutcomeReceiver<AggregateRecordsResponse<Long>,HealthConnectException>(){public void onResult(AggregateRecordsResponse<Long> r){f.complete(r);}public void onError(HealthConnectException e){f.completeExceptionally(e);}});return f.get(20,TimeUnit.SECONDS).get(metric);
 }
 private JSONObject readUsage(LocalDate day,Instant start,Instant end)throws Exception{
  JSONArray apps=new JSONArray();UsageStatsManager manager=getSystemService(UsageStatsManager.class);Map<String,UsageStats> stats=manager.queryAndAggregateUsageStats(start.toEpochMilli(),end.toEpochMilli());
  if(stats==null)throw new IllegalStateException("App usage unavailable.");
  for(UsageStats value:stats.values()){long seconds=Math.min(86400,value.getTotalTimeInForeground()/1000);if(seconds==0)continue;String pkg=value.getPackageName();String label=pkg;int category=-1;try{ApplicationInfo info=getPackageManager().getApplicationInfo(pkg,0);label=getPackageManager().getApplicationLabel(info).toString();category=info.category;}catch(PackageManager.NameNotFoundException ignored){}apps.put(new JSONObject().put("name",label).put("category",UsageCategories.classify(pkg,category)).put("seconds",seconds));}
  return new JSONObject().put("source","screen").put("date",day.toString()).put("apps",apps);
 }
 @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);out.putString("pendingExport",pendingExport);}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request!=SAVE||result!=RESULT_OK||data==null||pendingExport==null)return;try(OutputStream stream=getContentResolver().openOutputStream(data.getData())){if(stream==null)throw new IllegalStateException("Cannot open file");stream.write(pendingExport.getBytes(StandardCharsets.UTF_8));status.setText("Saved. Open LifeOS and import the JSON in Personal metrics.");pendingExport=null;}catch(Exception e){status.setText("File save failed: "+e.getMessage());}}
}
