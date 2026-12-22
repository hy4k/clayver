package in.clayver.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String HOME = "https://clayver.in/";
    private static final int CLAY = Color.rgb(232,207,186);
    private WebView web;
    private LinearLayout error;
    private ProgressBar progress;

    @Override public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        WebView.setWebContentsDebuggingEnabled(false);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(CLAY);
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
            root.requestApplyInsets();
        } else {
            root.setFitsSystemWindows(true);
        }
        web = new WebView(this);
        web.setBackgroundColor(CLAY);
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));

        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setSaveFormData(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setSafeBrowsingEnabled(true);
        CookieManager cookies=CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(web,false);

        progress = new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        FrameLayout.LayoutParams bar = new FrameLayout.LayoutParams(-1,dp(3),Gravity.TOP);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(Color.rgb(171,112,65)));
        root.addView(progress,bar);

        error = new LinearLayout(this);
        error.setOrientation(LinearLayout.VERTICAL);
        error.setPadding(dp(28),dp(28),dp(28),dp(28));
        error.setGravity(Gravity.CENTER);
        error.setBackgroundColor(CLAY);
        TextView heading = new TextView(this);
        heading.setText("Clayver is taking a moment");
        heading.setTextColor(Color.rgb(64,39,27));
        heading.setTextSize(24);
        heading.setGravity(Gravity.CENTER);
        error.addView(heading);
        TextView description = new TextView(this);
        description.setText("Check your connection and try again. Your ideas are in the cloud.");
        description.setTextColor(Color.rgb(100,62,45));
        description.setTextSize(16);
        description.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams desc = new LinearLayout.LayoutParams(-1,-2);
        desc.setMargins(0,dp(14),0,dp(14));
        error.addView(description,desc);
        Button retry=new Button(this);
        retry.setText("Try again");
        retry.setOnClickListener(v -> openHome());
        error.addView(retry);
        error.setVisibility(View.GONE);
        root.addView(error,new FrameLayout.LayoutParams(-1,-1));

        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v,int p) {
                progress.setProgress(p);
                progress.setVisibility(p==100?View.GONE:View.VISIBLE);
            }
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req) {
                if (!req.isForMainFrame()) return !isClayver(req.getUrl());
                return navigate(req.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,String url) {
                return navigate(Uri.parse(url));
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError err) {
                if(req.isForMainFrame()) showError();
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest req,WebResourceResponse response) {
                if(req.isForMainFrame() && response.getStatusCode()>=500) showError();
            }
            @Override public void onPageFinished(WebView v,String url) {
                CookieManager.getInstance().flush();
            }
        });
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::goBack);
        }
        openHome();
    }

    private int dp(int value){return Math.round(value*getResources().getDisplayMetrics().density);}
    private void openHome(){error.setVisibility(View.GONE);web.setVisibility(View.VISIBLE);web.loadUrl(HOME);}
    private void showError(){web.setVisibility(View.GONE);error.setVisibility(View.VISIBLE);progress.setVisibility(View.GONE);}
    private boolean isClayver(Uri uri){
        return uri!=null && "https".equalsIgnoreCase(uri.getScheme()) &&
            "clayver.in".equalsIgnoreCase(uri.getHost()) && uri.getUserInfo()==null &&
            (uri.getPort()==-1 || uri.getPort()==443);
    }
    private boolean navigate(Uri uri){
        if(isClayver(uri)) return false;
        if(uri!=null && "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost()!=null && uri.getUserInfo()==null) {
            try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}
            catch(Exception e){Toast.makeText(this,"No browser available",Toast.LENGTH_SHORT).show();}
        } else {
            Toast.makeText(this,"This link is not available in Clayver",Toast.LENGTH_SHORT).show();
        }
        return true;
    }
    private void goBack(){
        if(error.getVisibility()==View.VISIBLE){openHome();return;}
        if(web.canGoBack()) web.goBack(); else finish();
    }
    @Override public void onBackPressed(){goBack();}
    @Override protected void onPause(){super.onPause();CookieManager.getInstance().flush();web.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){if(web!=null){web.stopLoading();web.destroy();}super.onDestroy();}
}
