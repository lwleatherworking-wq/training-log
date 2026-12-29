package com.traininglog.app;

import android.app.Activity;
import android.os.Bundle;
import android.util.TypedValue;
import android.widget.ScrollView;
import android.widget.TextView;

/** Explains what Graft does with Health Connect data. Health Connect opens this from its permission screens. */
public class PrivacyActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        TextView t = new TextView(this);
        int pad = (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 20, getResources().getDisplayMetrics());
        t.setPadding(pad, pad, pad, pad);
        t.setTextSize(16);
        t.setText("Graft and your health data\n\n"
                + "Graft writes your finished workouts (name, activity type, start and end time, notes, each set "
                + "with its exercise and reps, estimated calories and any distance) and your bodyweight "
                + "entries to Health Connect, so other health apps can see them.\n\n"
                + "Graft reads your daily steps and resting heart rate from Health Connect to show them on "
                + "the Progress tab, and reads bodyweight so it doesn't send duplicates.\n\n"
                + "This data stays on your phone. Graft has no server and doesn't send it anywhere else. "
                + "You can turn any of this off at any time in Health Connect's settings.");
        ScrollView s = new ScrollView(this);
        s.addView(t);
        setContentView(s);
    }
}
