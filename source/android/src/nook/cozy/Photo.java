package nook.cozy;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.ParcelFileDescriptor;import android.provider.OpenableColumns;import java.io.*;
/** Hands one temporary photo to the camera app. */
public class Photo extends ContentProvider{
 static File dir(Context c){File d=new File(c.getCacheDir(),"photos");d.mkdirs();return d;}
 File file(Uri u)throws FileNotFoundException{String n=u.getLastPathSegment();if(n==null||!n.matches("[0-9]+\\.jpg"))throw new FileNotFoundException();return new File(dir(getContext()),n);}
 public boolean onCreate(){return true;}
 public String getType(Uri u){return"image/jpeg";}
 public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.parseMode(mode));}
 public Cursor query(Uri u,String[]p,String s,String[]a,String o){if(p==null)p=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};MatrixCursor c=new MatrixCursor(p,1);Object[]r=new Object[p.length];try{File f=file(u);for(int i=0;i<p.length;i++)r[i]=OpenableColumns.DISPLAY_NAME.equals(p[i])?f.getName():OpenableColumns.SIZE.equals(p[i])?(Object)Long.valueOf(f.length()):null;c.addRow(r);}catch(FileNotFoundException e){}return c;}
 public Uri insert(Uri u,ContentValues v){return null;}
 public int delete(Uri u,String s,String[]a){return 0;}
 public int update(Uri u,ContentValues v,String s,String[]a){return 0;}
}
