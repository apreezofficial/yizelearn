import {GoalCourses} from './Explore';
import {getCatalog} from '@/lib/catalog';

/** The course rail only shows published API courses. */
export async function HomeCourses() {
  const {courses, categories, error} = await getCatalog();
  const names = categories.filter(c => courses.some(x => x.category === c.name)).slice(0, 6).map(c => c.name);
  if (error) return <p role="alert">The course catalogue is unavailable. Please try again shortly.</p>;
  if (!names.length) return <p>No courses have been published yet. Please check back soon.</p>;
  return <GoalCourses courses={courses} categoryNames={names} />;
}
