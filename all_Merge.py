
import os

folder_path = r"D:/Anurag Path/Assessment/Credex/New folder/llm-cost-optimizer/All_Merge"
output_file = "out.txt"

with open(output_file, "w", encoding="utf-8") as outfile:

    for filename in sorted(os.listdir(folder_path)):
        file_path = os.path.join(folder_path, filename)

        if not os.path.isfile(file_path):
            continue

        if os.path.abspath(file_path) == os.path.abspath(output_file):
            continue

        try:
            with open(file_path, "r", encoding="utf-8") as infile:
                content = infile.read()

            outfile.write(f"{filename}:-\n")
            outfile.write(content)
            outfile.write("\n")
            outfile.write("-" * 60 + "\n")

        except (UnicodeDecodeError, PermissionError, OSError):
            print(f"Skipping file: {filename}")

    outfile.write("[END]\n")

print("Done! All files combined into out.txt")
