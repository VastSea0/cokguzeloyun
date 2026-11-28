package com.patinobeti.game;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.IOException;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int BACKGROUND = Color.rgb(44, 64, 27);

    private WebView game;
    private DisplayCutout displayCutout;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(BACKGROUND);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        game.setLongClickable(false);

        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        game.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                updateSafeArea();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!"https".equals(url.getScheme()) || !HOST.equals(url.getAuthority())) {
                    return null;
                }

                String path = url.getPath();
                if (path == null || path.contains("..")) return null;

                String mimeType;
                if (path.equals("/index.html")) {
                    mimeType = "text/html";
                } else if (path.startsWith("/src/") && path.endsWith(".js")) {
                    mimeType = "text/javascript";
                } else if (path.startsWith("/styles/") && path.endsWith(".css")) {
                    mimeType = "text/css";
                } else {
                    return null;
                }

                try {
                    return new WebResourceResponse(mimeType, "UTF-8", getAssets().open(path.substring(1)));
                } catch (IOException e) {
                    return null;
                }
            }
        });

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(BACKGROUND);
        root.addView(game, new FrameLayout.LayoutParams(-1, -1));
        if (Build.VERSION.SDK_INT >= 28) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                displayCutout = insets.getDisplayCutout();
                updateSafeArea();
                return insets;
            });
        }
        setContentView(root);
        hideSystemBars();
        game.loadUrl(START_URL);
    }

    private void updateSafeArea() {
        if (Build.VERSION.SDK_INT < 28) return;
        float density = getResources().getDisplayMetrics().density;
        DisplayCutout cutout = displayCutout;
        int left = cutout == null ? 0 : cutout.getSafeInsetLeft();
        int top = cutout == null ? 0 : cutout.getSafeInsetTop();
        int right = cutout == null ? 0 : cutout.getSafeInsetRight();
        int bottom = cutout == null ? 0 : cutout.getSafeInsetBottom();
        game.evaluateJavascript("(function(){const root=document.documentElement;if(!root)return;"
                + "root.style.setProperty('--pati-safe-left','" + left / density + "px');"
                + "root.style.setProperty('--pati-safe-top','" + top / density + "px');"
                + "root.style.setProperty('--pati-safe-right','" + right / density + "px');"
                + "root.style.setProperty('--pati-safe-bottom','" + bottom / density + "px');})()", null);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        game.evaluateJavascript("Boolean(window.patiGoBack && window.patiGoBack())",
                handled -> {
                    if (!"true".equals(handled)) super.onBackPressed();
                });
    }

    @Override
    protected void onResume() {
        super.onResume();
        game.onResume();
        game.evaluateJavascript("window.dispatchEvent(new Event('pati-foreground'))", null);
    }

    @Override
    protected void onPause() {
        game.evaluateJavascript("window.dispatchEvent(new Event('pati-background'))", null);
        game.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        ((FrameLayout) game.getParent()).removeView(game);
        game.destroy();
        super.onDestroy();
    }
}
