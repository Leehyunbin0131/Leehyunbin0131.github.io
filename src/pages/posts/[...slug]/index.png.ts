import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { renderOgPng } from "@/utils/og/renderOgPng";
import { getPostSlug } from "@/utils/getPostPaths";
import { postFilter } from "@/utils/postFilter";
import config from "@/config";

export async function getStaticPaths() {
  if (!config.features.dynamicOgImage) {
    return [];
  }

  const posts = await getCollection("posts").then(p =>
    p.filter(post => postFilter(post) && !post.data.ogImage)
  );

  return posts.map(post => ({
    params: { slug: getPostSlug(post.id, post.filePath) },
    props: post,
  }));
}

export const GET: APIRoute = async ({ props, url }) => {
  if (!config.features.dynamicOgImage) {
    return new Response(null, { status: 404, statusText: "Not found" });
  }

  return renderOgPng(
    [
      {
        type: "p",
        props: {
          style: {
            fontSize: 72,
            fontWeight: "bold",
            margin: "17px 0 0",
            maxHeight: "80%",
            letterSpacing: "-0.02em",
            overflowWrap: "break-word",
            overflow: "hidden",
          },
          children: props.data.title,
        },
      },
      {
        type: "div",
        props: {
          style: {
            display: "flex",
            justifyContent: "space-between",
            width: "100%",
            marginBottom: "8px",
            fontSize: 28,
          },
          children: [
            {
              type: "span",
              props: {
                children: [
                  "by ",
                  {
                    type: "span",
                    props: {
                      style: {
                        overflow: "hidden",
                        fontWeight: "bold",
                      },
                      children: props.data.author,
                    },
                  },
                ],
              },
            },
            {
              type: "span",
              props: {
                style: {
                  overflow: "hidden",
                  fontWeight: "bold",
                  color: "#9b450a",
                },
                children: config.site.title,
              },
            },
          ],
        },
      },
    ],
    url
  );
};
