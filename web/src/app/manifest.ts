import type {MetadataRoute} from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return {id:'https://yizelearn.com/',name:'yizelearn',short_name:'yizelearn',description:'Practical learning for your next chapter.',start_url:'/',display:'standalone',background_color:'#FDF8EF',theme_color:'#17335A',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'}]};
}
