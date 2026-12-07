package app.lifeos.companion;
import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;
public class PrivacyActivity extends Activity {
 @Override public void onCreate(Bundle state){super.onCreate(state);TextView view=new TextView(this);view.setPadding(32,48,32,32);view.setTextSize(18);view.setText("LifeOS Companion reads only the steps, sleep, weight and app foreground usage you permit. Nothing is collected in the background or sent over the network. When you export, you choose where the JSON file is saved, and decide whether to import it into your LifeOS account. You can revoke access any time in Android Settings.");setContentView(view);}
}
