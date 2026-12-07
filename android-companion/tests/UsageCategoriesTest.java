package app.lifeos.companion;
public class UsageCategoriesTest {
 public static void main(String[] args){
  if(!"study".equals(UsageCategories.classify("com.ichi2.anki",-1)))throw new AssertionError("Anki not classified as study");
  if(!"gaming".equals(UsageCategories.classify("com.example.game",0)))throw new AssertionError("Android game category ignored");
  if(!"social".equals(UsageCategories.classify("com.instagram.android",-1)))throw new AssertionError("Instagram not classified as social");
  if(!"other".equals(UsageCategories.classify("com.android.chrome",-1)))throw new AssertionError("Mixed-purpose browser must remain unclassified");
 }
}
