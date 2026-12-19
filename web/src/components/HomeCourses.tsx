import {GoalCourses} from './Explore';
import {getCatalog} from '@/lib/catalog';
import {StateArt} from './StateArt';

/** The course rail only shows published API courses. */
export async function HomeCourses() {
  const {courses, categories, error} = await getCatalog();
  const names = categories.filter(c => courses.some(x => x.category === c.name)).slice(0, 6).map(c => c.name);
  if (error) return <StateArt compact role="alert" art="teacher-python" title="The course shelf did not load">Please refresh in a moment. Your learning guides are still here.</StateArt>;
  if (!names.length) return <StateArt compact art="learner-live-class" title="The first courses are on their way">Instructors are preparing practical courses right now. Check back soon.</StateArt>;
  return <GoalCourses courses={courses} categoryNames={names} />;
}
