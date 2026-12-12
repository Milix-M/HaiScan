package jp.haiscan.mobile;
import android.app.*;
import android.os.*;
import android.content.*;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.*;
import android.widget.Toast;
import java.io.File;

public class Main extends Activity {
 WebView web;
 ValueCallback<Uri[]> pending;
 Uri photo=Uri.parse("content://jp.haiscan.mobile.photo/hand.jpg");
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  android.widget.FrameLayout root=new android.widget.FrameLayout(this);
  root.setBackgroundColor(0xfff3f6f3);
  root.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
  if(Build.VERSION.SDK_INT>=30){
   getWindow().setDecorFitsSystemWindows(false);
   // Keep the entire WebView, including dialogs, inside the safe area.
   root.setOnApplyWindowInsetsListener(new android.view.View.OnApplyWindowInsetsListener(){
    public android.view.WindowInsets onApplyWindowInsets(android.view.View v,android.view.WindowInsets insets){
     android.graphics.Insets safe=insets.getInsetsIgnoringVisibility(
       android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
     v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
     return android.view.WindowInsets.CONSUMED;
    }
   });
  }
  setContentView(root);
  if(Build.VERSION.SDK_INT>=30){
   int light=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
            |android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
   getWindow().getInsetsController().setSystemBarsAppearance(light,light);
   root.requestApplyInsets();
  }
  web.getSettings().setJavaScriptEnabled(true);
  web.getSettings().setAllowFileAccess(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(pending!=null)pending.onReceiveValue(null);
    pending=cb;
    boolean camera=p.isCaptureEnabled();
    Intent i;
    if(camera){
     new File(getCacheDir(),"hand.jpg").delete();
     i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
     i.putExtra(MediaStore.EXTRA_OUTPUT,photo);
     i.setClipData(ClipData.newRawUri("photo",photo));
     i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
    }else i=new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
    try{startActivityForResult(i,camera?1:2);}
    catch(Exception ex){pending=null;cb.onReceiveValue(null);Toast.makeText(Main.this,"撮影または画像選択に対応したアプリがありません",Toast.LENGTH_LONG).show();}
    return true;
   }
  });
  web.loadUrl("file:///android_asset/index.html");
 }
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(pending==null)return;
  Uri uri=request==1?photo:data==null?null:data.getData();
  pending.onReceiveValue(result==RESULT_OK&&uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
  pending=null;
 }
 protected void onDestroy(){new File(getCacheDir(),"hand.jpg").delete();super.onDestroy();}
}
