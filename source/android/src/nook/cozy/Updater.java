package nook.cozy;
import java.io.*;import java.net.*;import java.security.*;import java.security.spec.X509EncodedKeySpec;import java.util.*;
/** Fetches new versions of the game. Nothing is used unless it carries the maker's signature and every file matches it. */
class Updater{
 static final String KEY="MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA0qT8O01cc4EVFzKatBQdwf66eDOnZ0Sa9TWpNNKpPqyYetHiX5uyoYTbwEGZUdt/WukIN3bly5EduYQH6/ThHyljAsnLmcpSP7EmCI2yBLlFNeHQjnXWrgxnwrFdT5tduBaW5UfKafAQR1uX+qVtUqzJ142tp6h6A98nJaEoQcJUQuPjB1uyMHtvUUCgEmgnoqEndl1QVFV64pSxy/X5EZZqrIvi5n9vglW0uOQATtXfkkvSTqOAdr6P8INfM+nlh9a/I24QlJLTCQfUHVC+AwBbH2m6c+G5CsKDui/byPg2YwFnmFtXfuOYd3GTFkQ9TC1j9qfpQ15izLuxMeRHbYUrjeCbbwuJXvpmd4A5/KMqfh5bJDDlCRZxMcB8803o4C6EVRsUlAT/vayVT+UFKOVNq/dONzac+N4igQCCL/xoI1VGzCFVhAkwKM9AV5qURQeCH7HtDiqyds654fZJceduj5DyoX9LJHeJDPxYn0zqZms1MKLsFVJ0xT4VMTchAgMBAAE=";static final int SHELL=1;
 interface Built{InputStream open(String name)throws IOException;}
 interface Code{byte[]un64(String s);}
 static class Item{String n,h;int s;}
 final File dir;final Built built;final String base;final Code code;File now=null;
 Updater(File dir,Built built,String base,Code code){this.dir=dir;this.built=built;this.base=base;this.code=code;}
 static byte[]all(InputStream in,int max)throws IOException{try{ByteArrayOutputStream o=new ByteArrayOutputStream();byte[]b=new byte[16384];int n;while((n=in.read(b))>0){o.write(b,0,n);if(o.size()>max)throw new IOException("big");}return o.toByteArray();}finally{in.close();}}
 static String sha(byte[]b)throws GeneralSecurityException{StringBuilder s=new StringBuilder();for(byte x:MessageDigest.getInstance("SHA-256").digest(b))s.append(String.format("%02x",x&255));return s.toString();}
 static byte[]get(String u,int max)throws IOException{HttpURLConnection c=(HttpURLConnection)new URL(u).openConnection();c.setConnectTimeout(12000);c.setReadTimeout(20000);c.setUseCaches(false);try{if(c.getResponseCode()!=200)throw new IOException("http "+c.getResponseCode());return all(c.getInputStream(),max);}finally{c.disconnect();}}
 static int number(byte[]b){try{return Integer.parseInt(new String(b,"UTF-8").trim());}catch(Exception e){return 0;}}
 int num(File d){try{return number(all(d==null?built.open("version.txt"):new FileInputStream(new File(d,"version.txt")),100));}catch(IOException e){return 0;}}
 File home(int v){return new File(dir,"v"+v);}
 Properties state(){Properties p=new Properties();try{FileInputStream i=new FileInputStream(new File(dir,"state"));try{p.load(i);}finally{i.close();}}catch(IOException e){}return p;}
 void save(Properties p){dir.mkdirs();File t=new File(dir,"state.new");try{FileOutputStream o=new FileOutputStream(t);try{p.store(o,null);}finally{o.close();}t.renameTo(new File(dir,"state"));}catch(IOException e){}}
 static int in(Properties p,String k){try{return Integer.parseInt(p.getProperty(k,"0"));}catch(NumberFormatException e){return 0;}}
 static boolean bad(Properties p,int v){return(","+p.getProperty("bad","")+",").contains(","+v+",");}
 static void wipe(File f){File[]L=f.listFiles();if(L!=null)for(File x:L)wipe(x);f.delete();}
 /** which copy to play: the newest good one. One that fails to start three times is never tried again */
 synchronized void choose(){Properties p=state();int v=in(p,"v");now=null;if(v>num(null)&&!bad(p,v)&&num(home(v))==v){boolean go=true;if(in(p,"ok")==0){int t=in(p,"tries")+1;p.setProperty("tries",""+t);if(t>3){String b=p.getProperty("bad","");p.setProperty("bad",b.isEmpty()?""+v:b+","+v);p.setProperty("v","0");go=false;}save(p);}if(go)now=home(v);}File[]L=dir.listFiles();if(L!=null)for(File f:L)if(f.isDirectory()&&f.getName().matches("v[0-9]+")&&!f.equals(now)&&!f.getName().equals("v"+in(p,"v")))wipe(f);}
 synchronized void alive(){Properties p=state();int v=in(p,"v");if(v>0&&now!=null&&now.equals(home(v))&&in(p,"ok")==0){p.setProperty("ok","1");p.setProperty("tries","0");save(p);}}
 synchronized InputStream open(String n)throws IOException{if(!n.matches("[a-z0-9][a-z0-9.-]{0,60}"))throw new FileNotFoundException();return now==null?built.open(n):new FileInputStream(new File(now,n));}
 int playing(){return num(now);}
 /** 0 nothing new, -1 the app itself has to be replaced, otherwise the version that is ready to play */
 int check()throws Exception{byte[]body=get(base+"manifest.txt",200000),sig=code.un64(new String(get(base+"manifest.sig",5000),"UTF-8").trim());Signature g=Signature.getInstance("SHA256withRSA");g.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(code.un64(KEY))));g.update(body);if(!g.verify(sig))throw new IOException("signature");
  int v=0,needs=0;boolean main=false,ver=false;List<Item>files=new ArrayList<Item>();for(String l:new String(body,"UTF-8").split("\n")){l=l.trim();if(l.isEmpty())continue;String[]w=l.split(" ");if(w[0].equals("version"))v=Integer.parseInt(w[1]);else if(w[0].equals("needs"))needs=Integer.parseInt(w[1]);else if(w[0].equals("file")&&w.length==4&&w[1].matches("[a-z0-9][a-z0-9.-]{0,60}")&&w[2].matches("[a-f0-9]{64}")){Item i=new Item();i.n=w[1];i.h=w[2];i.s=Integer.parseInt(w[3]);if(i.s<1||i.s>30000000)throw new IOException("manifest");files.add(i);main|=i.n.equals("index.html");ver|=i.n.equals("version.txt");}else throw new IOException("manifest");}
  if(v<1||needs<1||!main||!ver)throw new IOException("manifest");Properties p=state();if(v<=playing()||bad(p,v))return 0;if(needs>SHELL)return-1;if(in(p,"v")==v&&num(home(v))==v)return v;
  File t=new File(dir,"v"+v+".part");wipe(t);if(!t.mkdirs())throw new IOException("folder");for(Item i:files){byte[]b=null;try{b=all(open(i.n),30000000);if(!sha(b).equals(i.h))b=null;}catch(IOException e){b=null;}if(b==null){b=get(base+i.n+"?v="+v,i.s);if(b.length!=i.s||!sha(b).equals(i.h))throw new IOException("file "+i.n);}FileOutputStream o=new FileOutputStream(new File(t,i.n));try{o.write(b);}finally{o.close();}}
  if(num(t)!=v)throw new IOException("version");synchronized(this){wipe(home(v));if(!t.renameTo(home(v)))throw new IOException("move");p=state();p.setProperty("v",""+v);p.setProperty("ok","0");p.setProperty("tries","0");save(p);}return v;}
}
