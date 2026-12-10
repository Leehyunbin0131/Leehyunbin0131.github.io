import type { APIRoute } from "astro";
import { renderOgPng } from "@/utils/og/renderOgPng";
import config from "@/config";

export const GET: APIRoute = context =>
  renderOgPng(
    [
      {
        type: "div",
        props: {
          style: {
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            height: "90%",
            maxHeight: "90%",
            overflow: "hidden",
            textAlign: "center",
          },
          children: [
            {
              type: "p",
              props: {
                style: {
                  fontSize: 72,
                  fontWeight: "bold",
                  margin: "0 0 31px",
                  width: "100%",
                },
                children: config.site.title,
              },
            },
            {
              type: "p",
              props: {
                style: {
                  fontSize: 28,
                  margin: 0,
                  width: "100%",
                  color: "#655c53",
                },
                children: config.site.description,
              },
            },
          ],
        },
      },
      {
        type: "div",
        props: {
          style: {
            display: "flex",
            justifyContent: "flex-end",
            width: "100%",
            marginBottom: "8px",
            fontSize: 28,
          },
          children: {
            type: "span",
            props: {
              style: {
                overflow: "hidden",
                fontWeight: "bold",
                color: "#9b450a",
              },
              children: new URL(config.site.url).hostname,
            },
          },
        },
      },
    ],
    context.url
  );
