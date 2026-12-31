package com.lolleh.sabisalone;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.animation.Animation;
import android.view.animation.AnimationUtils;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private View splashOverlay;
    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        final FrameLayout root = getWindow().getDecorView().findViewById(android.R.id.content);
        splashOverlay = getLayoutInflater().inflate(R.layout.activity_splash, root, false);
        root.addView(splashOverlay);

        ImageView logo = splashOverlay.findViewById(R.id.splash_logo);
        Animation anim = AnimationUtils.loadAnimation(this, R.anim.splash_logo_in);
        logo.startAnimation(anim);

        final WebView webView = getBridge().getWebView();
        final long startedAt = System.currentTimeMillis();
        final Runnable check = new Runnable() {
            @Override
            public void run() {
                if (splashOverlay == null) return;
                boolean loaded = webView.getProgress() >= 100
                        && webView.getUrl() != null
                        && !webView.getUrl().equals("about:blank");
                boolean minTimeElapsed = (System.currentTimeMillis() - startedAt) >= 900;
                if (loaded && minTimeElapsed) {
                    hideSplash();
                } else {
                    handler.postDelayed(this, 200);
                }
            }
        };
        handler.postDelayed(check, 500);

        // Safety fallback so users are never stuck on splash.
        handler.postDelayed(this::hideSplash, 8000);
    }

    private void hideSplash() {
        if (splashOverlay == null) return;
        final View overlay = splashOverlay;
        splashOverlay = null;
        overlay.animate().alpha(0f).setDuration(250).withEndAction(() -> {
            if (overlay.getParent() instanceof FrameLayout) {
                ((FrameLayout) overlay.getParent()).removeView(overlay);
            }
        }).start();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
