import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  ComboboxItem,
  Select,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { CreateReportRequestDto, ReportService } from "@repo/wrapper/server";
import { useMutation } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const ReportCreateFormSchema = z.object({
  category: z.enum(CreateReportRequestDto.category),
  reason: z.string().optional(),
});

type ReportCreateFormValues = z.infer<typeof ReportCreateFormSchema>;

/** UI order of the categories, independent of the generated enum order. */
const REPORT_CATEGORIES = [
  CreateReportRequestDto.category.SPAM,
  CreateReportRequestDto.category.PERSONAL,
  CreateReportRequestDto.category.NUDITY,
  CreateReportRequestDto.category.SPOILER,
  CreateReportRequestDto.category.SENSITIVE,
  CreateReportRequestDto.category.OTHER,
] as const;

export interface ReportCreateFormProps {
  sourceId: string;
  sourceType: CreateReportRequestDto.sourceType;
  onSuccess?: () => void;
}

const ReportCreateForm = ({
  sourceId,
  sourceType,
  onSuccess,
}: ReportCreateFormProps) => {
  const { t } = useTranslation();
  const { register, watch, handleSubmit, setValue } =
    useForm<ReportCreateFormValues>({
      mode: "onSubmit",
      resolver: zodResolver(ReportCreateFormSchema),
      defaultValues: {
        reason: undefined,
        category: CreateReportRequestDto.category.SPAM,
      },
    });

  const categorySelectOptions = useMemo<ComboboxItem[]>(() => {
    return REPORT_CATEGORIES.map((value) => ({
      label: t(`reports.categories.${value}.label`),
      value,
    }));
  }, [t]);

  const selectedCategory = watch("category");

  const selectedCategoryDescription = t(
    `reports.categories.${selectedCategory}.description`,
  );

  const reportCreateMutation = useMutation({
    mutationFn: async (data: ReportCreateFormValues) => {
      await ReportService.reportControllerCreateV1({
        sourceId,
        sourceType,
        category: data.category,
        reason: data.reason,
      });
    },
    onError: () => {
      notifications.show({
        color: "red",
        message: t("reports.messages.error"),
      });
    },
    onSuccess: () => {
      notifications.show({
        color: "green",
        message: t("reports.messages.success"),
      });

      if (onSuccess) onSuccess();
    },
  });

  return (
    <form
      className={"w-full h-full"}
      onSubmit={handleSubmit((data) => reportCreateMutation.mutate(data))}
    >
      <Stack className={"w-full h-full"}>
        <Select
          withAsterisk
          value={selectedCategory}
          onChange={(v) => {
            if (v) {
              setValue("category", v as CreateReportRequestDto.category);
            }
          }}
          name={"category"}
          allowDeselect={false}
          label={t("reports.labels.category")}
          data={categorySelectOptions}
          description={selectedCategoryDescription}
        />
        <Textarea
          {...register("reason")}
          label={t("reports.labels.reason")}
          description={t("reports.descriptions.reason")}
        />
        <Text className={"text-dimmed text-sm"}>
          {t("reports.descriptions.privacy")}
        </Text>
        <Button className={"mt-2"} type={"submit"}>
          {t("reports.buttons.submit")}
        </Button>
      </Stack>
    </form>
  );
};

export { ReportCreateForm };
