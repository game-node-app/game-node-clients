"use client";

import { useCustomTable } from "@/components/table/hooks/use-custom-table";
import { Badge, Group, Paper, Text, Tooltip } from "@mantine/core";
import {
  reportCategoryToDescription,
  reportCategoryToString,
  reportSourceTypeToString,
  UserAvatarGroup,
  useReports,
} from "@repo/ui";
import { ReportQueueEntryDto } from "@repo/wrapper/server";
import { PaginationState } from "@tanstack/table-core";
import { MantineReactTable, MRT_ColumnDef } from "mantine-react-table";
import { useRouter } from "next/router";
import React from "react";
import { HTML_SOURCE_TYPES } from "./constants";
import { SnapshotImage } from "./SnapshotImage";
import { getSnapshotImageUrls } from "./util/getSnapshotImageUrls";

const BLOCK_TAG_NAMES: ReadonlySet<string> = new Set([
  "address",
  "article",
  "aside",
  "blockquote",
  "br",
  "dd",
  "div",
  "dl",
  "dt",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "li",
  "main",
  "nav",
  "ol",
  "p",
  "pre",
  "section",
  "table",
  "td",
  "th",
  "tr",
  "ul",
]);

const PREVIEW_MAX_LENGTH = 140;

function htmlToPlainText(html: string): string {
  if (typeof DOMParser === "undefined") {
    return html.replace(/<[^>]*>/g, " ");
  }

  const parsed = new DOMParser().parseFromString(html, "text/html");
  const parts: string[] = [];

  // Block boundaries become spaces so textContent-style extraction does not
  // glue paragraphs and list items together.
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent ?? "");
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return;
    }
    const element = node as Element;
    const isBlock = BLOCK_TAG_NAMES.has(element.tagName.toLowerCase());
    if (isBlock) {
      parts.push(" ");
    }
    element.childNodes.forEach(visit);
    if (isBlock) {
      parts.push(" ");
    }
  };

  parsed.body.childNodes.forEach(visit);
  return parts.join("");
}

const IMAGE_TAG = /<img\b/i;

type SnapshotPreview =
  | { type: "text"; text: string }
  | { type: "image"; src: string };

function getSnapshotPreview(entry: ReportQueueEntryDto): SnapshotPreview {
  const snapshot = entry.targetSnapshot;
  if (!snapshot) {
    return { type: "text", text: "No snapshot" };
  }

  if (snapshot.text?.trim()) {
    const isHtml = HTML_SOURCE_TYPES.has(entry.sourceType);
    const normalized = (isHtml ? htmlToPlainText(snapshot.text) : snapshot.text)
      .replace(/\s+/g, " ")
      .trim();

    if (normalized) {
      return {
        type: "text",
        text:
          normalized.length > PREVIEW_MAX_LENGTH
            ? `${normalized.slice(0, PREVIEW_MAX_LENGTH).trimEnd()}…`
            : normalized,
      };
    }

    // A post made only of images has no text to extract.
    if (isHtml && IMAGE_TAG.test(snapshot.text)) {
      return { type: "text", text: "Image" };
    }
  }

  if (snapshot.username) {
    return { type: "text", text: snapshot.username };
  }

  const [firstImage] = getSnapshotImageUrls(entry);
  if (firstImage) {
    return { type: "image", src: firstImage };
  }

  return { type: "text", text: "No preview" };
}

function getPreviewLabel(entry: ReportQueueEntryDto): string {
  const preview = getSnapshotPreview(entry);
  return preview.type === "image" ? "Image" : preview.text;
}

const columns: MRT_ColumnDef<ReportQueueEntryDto>[] = [
  {
    accessorKey: "id",
    header: "Id",
  },
  {
    id: "category",
    header: "Category",
    accessorFn: (row) => reportCategoryToString(row.category),
    Cell: ({ row }) => (
      <Group gap={4} wrap="nowrap">
        <Tooltip label={reportCategoryToDescription(row.original.category)}>
          <Text>{reportCategoryToString(row.original.category)}</Text>
        </Tooltip>
        <Badge variant={"light"} size={"sm"}>
          {row.original.reportCount}{" "}
          {row.original.reportCount === 1 ? "report" : "reports"}
        </Badge>
      </Group>
    ),
  },
  {
    accessorKey: "sourceType",
    header: "Reported content",
    accessorFn: (row) => reportSourceTypeToString(row.sourceType),
  },
  {
    id: "snapshot",
    header: "Preview",
    accessorFn: (row) => getPreviewLabel(row),
    Cell: ({ row }) => {
      const preview = getSnapshotPreview(row.original);
      if (preview.type === "image") {
        return <SnapshotImage src={preview.src} width={56} height={56} />;
      }
      return (
        <Text size={"sm"} lineClamp={2} className={"text-left"}>
          {preview.text}
        </Text>
      );
    },
  },
  {
    header: "Author",
    accessorKey: "targetProfileUserId",
    Cell: (props) => {
      return (
        <UserAvatarGroup userId={props.row.original.targetProfileUserId} />
      );
    },
  },
  {
    header: "Reported by",
    accessorKey: "profileUserId",
    Cell: (props) => {
      return <UserAvatarGroup userId={props.row.original.profileUserId} />;
    },
  },
  {
    accessorFn: (row) => (row.isClosed ? "Closed" : "Open"),
    header: "Status",
    filterVariant: "select",
    mantineFilterSelectProps: {
      data: [
        { label: "Open", value: "Open" },
        { label: "Closed", value: "Closed" },
      ],
    },
    Cell: ({ row }) => {
      return (
        <Badge color={row.original.isClosed ? "green" : "red"}>
          {row.original.isClosed ? "Closed" : "Open"}
        </Badge>
      );
    },
  },
  {
    header: "Created At",
    accessorFn: (row) => new Date(row.createdAt).toLocaleString("en-US"),
    sortingFn: (rowA, rowB, _columnId) => {
      const createDateA = new Date(rowA.original.createdAt);
      const createDateB = new Date(rowB.original.createdAt);

      return createDateA.getTime() - createDateB.getTime();
    },
    id: "createdAt",
  },
];

const ReportsTable = () => {
  const router = useRouter();

  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const pageAsOffset = pagination.pageSize * pagination.pageIndex;

  const reportsQuery = useReports(pageAsOffset, pagination.pageSize, true);

  const data = reportsQuery.data?.data;

  const table = useCustomTable<ReportQueueEntryDto>({
    columns,
    data: data ?? [],
    rowCount: reportsQuery.data?.pagination.totalItems ?? 0,
    state: {
      isLoading: reportsQuery.isLoading,
      showAlertBanner: reportsQuery.isError,
      showProgressBars: reportsQuery.isFetching,
      pagination,
    },
    initialState: {
      sorting: [
        {
          id: "createdAt",
          desc: true,
        },
      ],
    },
    manualPagination: true,
    pageCount: reportsQuery.data?.pagination.totalPages ?? 1,
    onPaginationChange: setPagination,
    mantineTableBodyRowProps: ({ row }) => ({
      onClick: () => {
        router.push(`/dashboard/report/${row.original.id}`);
      },
      style: {
        cursor: "pointer",
      },
    }),
  });

  return (
    <Paper withBorder radius="md" p="md" mt="lg">
      <MantineReactTable table={table} />
    </Paper>
  );
};

export default ReportsTable;
