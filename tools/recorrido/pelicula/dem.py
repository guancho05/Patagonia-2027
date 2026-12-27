import numpy as np,rasterio
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_bounds
W,S,E,N=-71.85,-40.68,-71.25,-40.25
w,h=2040,1912   # ~25 m
T=from_bounds(W,S,E,N,w,h);a=np.zeros((h,w),np.float32)
with rasterio.open('/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S41_00_W072_00_DEM/Copernicus_DSM_COG_10_S41_00_W072_00_DEM.tif') as d: reproject(rasterio.band(d,1),a,dst_transform=T,dst_crs='EPSG:4326',resampling=Resampling.bilinear)
np.save('dem.npy',a)
c=np.zeros((h*2,w*2),np.uint8)
with rasterio.open('/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_S42W072_Map.tif') as d: reproject(rasterio.band(d,1),c,dst_transform=from_bounds(W,S,E,N,w*2,h*2),dst_crs='EPSG:4326',resampling=Resampling.nearest)
np.save('cob.npy',c);print(a.min(),a.max(),np.unique(c,return_counts=True))
