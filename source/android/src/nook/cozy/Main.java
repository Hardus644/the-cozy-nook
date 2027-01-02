package nook.cozy;
import android.app.Activity;import android.content.*;import android.graphics.Color;import android.net.Uri;import android.os.*;import android.provider.MediaStore;import android.view.*;import android.webkit.*;import android.widget.Toast;
import java.io.*;import java.net.*;import java.util.*;
public class Main extends Activity{
 static final String HOST="appassets.androidplatform.net",HOME="https://"+HOST+"/index.html";
 WebView web;Updater up;boolean checked=false;ValueCallback<Uri[]>pick;Uri shot;File shotFile;
 protected void onCreate(Bundle b){super.onCreate(b);
  if(Build.VERSION.SDK_INT>=28)try{WindowManager.LayoutParams p=getWindow().getAttributes();WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p,1);getWindow().setAttributes(p);}catch(Exception e){}
  File[]old=Photo.dir(this).listFiles();if(old!=null)for(File f:old)f.delete();
  up=new Updater(new File(getFilesDir(),"updates"),new Updater.Built(){public InputStream open(String n)throws IOException{return getAssets().open("game/"+n);}},"https://raw.githubusercontent.com/Hardus644/the-cozy-nook/main/update/",new Updater.Code(){public byte[]un64(String s){return android.util.Base64.decode(s,android.util.Base64.DEFAULT);}});up.choose();
  web=new WebView(this);web.setBackgroundColor(Color.rgb(255,233,216));web.setOverScrollMode(View.OVER_SCROLL_NEVER);setContentView(web);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setDatabaseEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setTextZoom(100);s.setSupportZoom(false);
  web.addJavascriptInterface(new Bridge(),"cozyAndroid");
  web.setWebViewClient(new WebViewClient(){
   public void onPageFinished(WebView v,String u){place();}
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return!HOST.equals(r.getUrl().getHost());}
   public boolean shouldOverrideUrlLoading(WebView v,String u){return!HOST.equals(Uri.parse(u).getHost());}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return answer(r);}
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]>cb,FileChooserParams p){return choose(cb,p);}
  });
  web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){public WindowInsets onApplyWindowInsets(View v,WindowInsets i){camera(i);return v.onApplyWindowInsets(i);}});
  web.loadUrl(HOME);
 }
 /* every phone says where its front camera or notch is; the game keeps its buttons out of that space */
 int[]cut=new int[4];
 void camera(WindowInsets i){int[]c=new int[4];if(Build.VERSION.SDK_INT>=28)try{Object d=WindowInsets.class.getMethod("getDisplayCutout").invoke(i);if(d!=null){String[]n={"Top","Right","Bottom","Left"};for(int k=0;k<4;k++)c[k]=((Integer)d.getClass().getMethod("getSafeInset"+n[k]).invoke(d)).intValue();}}catch(Exception e){}cut=c;place();}
 void place(){float q=getResources().getDisplayMetrics().density;String[]v={"st","sr","sb","sl"},n={"top","right","bottom","left"};StringBuilder b=new StringBuilder("(()=>{const s=document.documentElement.style;");for(int k=0;k<4;k++)b.append("s.setProperty('--").append(v[k]).append("','max(env(safe-area-inset-").append(n[k]).append(",0px),").append((int)Math.ceil(cut[k]/q)).append("px)');");web.evaluateJavascript(b.append("})()").toString(),null);}
 static String type(String n){return n.endsWith(".html")?"text/html":n.endsWith(".js")?"text/javascript":n.endsWith(".png")?"image/png":n.endsWith(".woff2")?"font/woff2":n.endsWith(".webmanifest")?"application/manifest+json":n.endsWith(".txt")?"text/plain":"application/octet-stream";}
 static boolean books(String h){return h.equals("openlibrary.org")||h.endsWith(".openlibrary.org")||h.equals("www.googleapis.com")||h.equals("books.google.com");}
 static WebResourceResponse none(int code){return new WebResourceResponse("text/plain","utf-8",code,"Unavailable",open(),new ByteArrayInputStream(new byte[0]));}
 static Map<String,String>open(){Map<String,String>h=new HashMap<String,String>();h.put("Access-Control-Allow-Origin","*");return h;}
 /* the game's own files come from inside the app; book searches go out to the book sites */
 WebResourceResponse answer(WebResourceRequest r){Uri u=r.getUrl();String h=u.getHost();if(h==null)return null;
  if(h.equals(HOST)){String n=u.getPath()==null?"":u.getPath().substring(1);if(n.isEmpty())n="index.html";try{String t=type(n);return new WebResourceResponse(t,t.startsWith("text")||t.endsWith("json")?"utf-8":null,200,"OK",open(),up.open(n));}catch(IOException e){return none(404);}}
  if(!"https".equals(u.getScheme())||!books(h)||!"GET".equals(r.getMethod()))return null;
  try{HttpURLConnection c=(HttpURLConnection)new URL(u.toString()).openConnection();c.setConnectTimeout(12000);c.setReadTimeout(15000);c.setRequestProperty("User-Agent","TheCozyNook/1.0 (Android)");int code=c.getResponseCode();if(code<200||code>299){c.disconnect();return none(code>=400&&code<600?code:502);}
   String ct=c.getContentType(),t=ct==null?"application/octet-stream":ct.split(";")[0].trim();Map<String,String>m=open();m.put("Cache-Control","max-age=604800");return new WebResourceResponse(t,t.startsWith("image")?null:"utf-8",200,"OK",m,new BufferedInputStream(c.getInputStream()));
  }catch(Exception e){return none(503);}}
 boolean choose(ValueCallback<Uri[]>cb,WebChromeClient.FileChooserParams p){if(pick!=null)pick.onReceiveValue(null);pick=cb;shot=null;boolean image=false;String[]a=p.getAcceptTypes();if(a!=null)for(String t:a)if(t!=null&&t.startsWith("image"))image=true;
  try{if(image&&p.isCaptureEnabled()){String n=System.currentTimeMillis()+".jpg";shotFile=new File(Photo.dir(this),n);shotFile.createNewFile();shot=Uri.parse("content://nook.cozy.photo/"+n);Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);i.putExtra(MediaStore.EXTRA_OUTPUT,shot);i.setClipData(ClipData.newRawUri("",shot));i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);startActivityForResult(i,1);}
   else{Intent i=new Intent(Intent.ACTION_GET_CONTENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(image?"image/*":"*/*");startActivityForResult(i,2);}
  }catch(Exception e){pick=null;cb.onReceiveValue(null);Toast.makeText(this,"No app on this phone can do that.",Toast.LENGTH_LONG).show();}return true;}
 protected void onActivityResult(int q,int res,Intent d){if(pick==null)return;Uri u=null;if(res==RESULT_OK)u=q==1?(shotFile!=null&&shotFile.length()>0?shot:null):d==null?null:d.getData();ValueCallback<Uri[]>cb=pick;pick=null;cb.onReceiveValue(u==null?null:new Uri[]{u});}
 final java.util.concurrent.ExecutorService pool=java.util.concurrent.Executors.newCachedThreadPool();
 void reply(final String id,final int code,final String text){if(!id.matches("c[0-9]+"))return;final String js="cozyNet('"+id+"',"+code+","+org.json.JSONObject.quote(text).replace("\u2028","\\u2028").replace("\u2029","\\u2029")+")";runOnUiThread(new Runnable(){public void run(){if(!isDestroyed())web.evaluateJavascript(js,null);}});}
 static byte[]all(InputStream in)throws IOException{ByteArrayOutputStream o=new ByteArrayOutputStream();byte[]b=new byte[16384];int n;while((n=in.read(b))>0){o.write(b,0,n);if(o.size()>16000000)throw new IOException("big");}return o.toByteArray();}
 void look(){pool.execute(new Runnable(){public void run(){int v=0;try{v=up.check();}catch(Exception e){checked=false;}final int r=v;if(r!=0)runOnUiThread(new Runnable(){public void run(){if(!isDestroyed())web.evaluateJavascript("window.cozyUpdate&&cozyUpdate("+r+")",null);}});}});}
 class Bridge{
  @JavascriptInterface public void alive(){up.alive();if(!checked){checked=true;look();}}
  @JavascriptInterface public void exit(){runOnUiThread(new Runnable(){public void run(){if(Build.VERSION.SDK_INT>=21)finishAndRemoveTask();else finish();}});}
  @JavascriptInterface public void restart(){runOnUiThread(new Runnable(){public void run(){up.choose();checked=false;web.clearCache(true);web.loadUrl(HOME);}});}
  @JavascriptInterface public void shop(){runOnUiThread(new Runnable(){public void run(){try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/Hardus644/the-cozy-nook/releases/latest")));}catch(Exception e){}}});}
  /* the link to the computer: only to addresses inside the home network */
  @JavascriptInterface public void net(final String id,final String addr,final String body,final int ms){pool.execute(new Runnable(){public void run(){int code=0;String text="";HttpURLConnection c=null;try{if(!addr.matches("[0-9]{1,3}(\\.[0-9]{1,3}){3}:[0-9]{2,5}"))throw new IOException("address");InetAddress a=InetAddress.getByName(addr.substring(0,addr.indexOf(':')));if(!a.isSiteLocalAddress()&&!a.isLinkLocalAddress())throw new IOException("address");c=(HttpURLConnection)new URL("http://"+addr+"/cozy").openConnection(Proxy.NO_PROXY);c.setConnectTimeout(4000);c.setReadTimeout(Math.max(3000,Math.min(40000,ms)));c.setInstanceFollowRedirects(false);c.setDoOutput(true);byte[]b=body.getBytes("UTF-8");c.setFixedLengthStreamingMode(b.length);c.setRequestProperty("Content-Type","text/plain");OutputStream o=c.getOutputStream();o.write(b);o.close();code=c.getResponseCode();if(code==200)text=new String(all(c.getInputStream()),"UTF-8");}catch(Exception e){if(code==200)code=0;}finally{if(c!=null)c.disconnect();}reply(id,code,text);}});}
  @JavascriptInterface public void find(final String id){pool.execute(new Runnable(){public void run(){Set<String>L=new LinkedHashSet<String>();DatagramSocket s=null;try{s=new DatagramSocket();s.setBroadcast(true);s.setSoTimeout(300);byte[]q="COZY?1".getBytes("UTF-8");Set<InetAddress>to=new LinkedHashSet<InetAddress>();to.add(InetAddress.getByName("255.255.255.255"));for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces()))if(n.isUp()&&!n.isLoopback())for(InterfaceAddress i:n.getInterfaceAddresses())if(i.getBroadcast()!=null)to.add(i.getBroadcast());
    long end=System.currentTimeMillis()+2600,next=0;while(System.currentTimeMillis()<end&&(L.isEmpty()||System.currentTimeMillis()<end-1600)){if(System.currentTimeMillis()>next){next=System.currentTimeMillis()+700;for(InetAddress a:to)try{s.send(new DatagramPacket(q,q.length,a,47811));}catch(IOException e){}}byte[]b=new byte[64];DatagramPacket p=new DatagramPacket(b,64);try{s.receive(p);}catch(SocketTimeoutException e){continue;}String t=new String(b,0,p.getLength(),"UTF-8");if(t.matches("COZY!1 [0-9]{2,5} [a-f0-9]{8}")){String[]w=t.split(" ");L.add(p.getAddress().getHostAddress()+":"+w[1]+" "+w[2]);}}
   }catch(Exception e){}finally{if(s!=null)s.close();}StringBuilder o=new StringBuilder();for(String x:L)o.append(x).append("\n");reply(id,200,o.toString());}});}
  @JavascriptInterface public String save(String name,String text){if(name==null||text==null||!name.matches("Cozy Nook [0-9 .-]+\\.json"))return"refused";try{OutputStream o;
   if(Build.VERSION.SDK_INT>=29){ContentValues v=new ContentValues();v.put("_display_name",name);v.put("mime_type","application/json");v.put("relative_path","Documents/The Cozy Nook/Save games");Uri u=getContentResolver().insert(MediaStore.Files.getContentUri("external"),v);if(u==null)return"no place to save";o=getContentResolver().openOutputStream(u);}
   else{File f=new File(getExternalFilesDir(null),"Save games");f.mkdirs();o=new FileOutputStream(new File(f,name));}
   try{o.write(text.getBytes("UTF-8"));}finally{o.close();}return"";}catch(Exception e){return String.valueOf(e);}}
 }
 void full(){getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);}
 public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)full();}
 protected void onPause(){super.onPause();web.onPause();}
 protected void onResume(){super.onResume();web.onResume();full();}
 protected void onDestroy(){pool.shutdownNow();web.destroy();super.onDestroy();}
 static final String BACK="(()=>{const q=i=>document.getElementById(i),d=[...document.querySelectorAll('dialog[open]')].pop();if(d){d.close();return 1}for(const[i,b]of[['bye','again'],['me','mex'],['music','mux']])if(q(i)&&!q(i).hidden){q(b).click();return 1}if(!q('arr').hidden){(q('pdone')||q('adone')).click();return 1}return 0})()";
 public void onBackPressed(){web.evaluateJavascript(BACK,new ValueCallback<String>(){public void onReceiveValue(String v){if(!"1".equals(v))moveTaskToBack(true);}});}
}
