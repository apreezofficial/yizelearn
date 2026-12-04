import {FeedbackForm} from '@/components/FeedbackForm';
import {pageMetadata} from '@/lib/metadata';
export const metadata=pageMetadata('/dashboard/feedback',{noindex:true});
export default function Page(){return <FeedbackForm/>;}
