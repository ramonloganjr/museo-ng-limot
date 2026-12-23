import type { APIRoute } from 'astro';
import { auditFile, dataFiles } from '../../data/dataset.ts';
import { content, today } from '../../data/site.ts';

export const getStaticPaths = () => [...dataFiles(content, today), auditFile(content) ?? []].flat().map((f) => ({ params: { file: f.file }, props: { body: f.body } }));
export const GET: APIRoute = ({ props }) => new Response(props['body'] as string);
