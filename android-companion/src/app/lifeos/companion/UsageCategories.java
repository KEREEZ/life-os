package app.lifeos.companion;
import java.util.Locale;
public final class UsageCategories {
 public static String classify(String packageName,int category){
  String p=packageName.toLowerCase(Locale.ROOT);
  if(p.equals("com.ichi2.anki")||p.equals("com.duolingo")||p.contains("quizlet")||p.contains("medscape")||p.contains("upToDate".toLowerCase(Locale.ROOT)))return "study";
  if(category==0||p.contains("mihoyo")||p.contains("hoyoverse")||p.contains("minecraft"))return "gaming";
  if(category==4||p.contains("instagram")||p.contains("tiktok")||p.contains("facebook")||p.contains("snapchat")||p.contains("twitter")||p.contains("youtube"))return "social";
  return "other";
 }
}
